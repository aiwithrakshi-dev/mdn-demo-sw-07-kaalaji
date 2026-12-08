/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { families, invites, memberships, passwordResets, sessions, users, vendors, vendorUsers } from "../../drizzle/schema";
import { createSession, destroySession, hashPassword, logAudit, passwordProblem, verifyPassword } from "../auth";
import { membershipOf } from "../access";
import { seedDemoData } from "../seed";

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.");

const DEMO_ACCOUNTS = [
  { email: "priya@raofamily.demo", label: "Priya Rao", detail: "Family admin, Rao family" },
  { email: "arjun@raofamily.demo", label: "Arjun Rao", detail: "Family member in Dubai" },
  { email: "vikram@sharmafamily.demo", label: "Vikram Sharma", detail: "Family admin, US Pacific" },
  { email: "coordinator@kaalaji.demo", label: "Meera Nair", detail: "Care coordinator" },
  { email: "lead@kaalaji.demo", label: "Suresh Kamath", detail: "Coordinator lead" },
  { email: "vendor@hassannurses.demo", label: "Hassan Home Nurses", detail: "Vendor portal" },
  { email: "admin@kaalaji.demo", label: "Kaalaji Admin", detail: "Platform admin" },
];

export const authRouter = router({
  me: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.user) return { user: null, membership: null, vendor: null };
    const { passwordHash: _ph, failedLogins: _fl, ...safe } = ctx.user;
    const m = ctx.user.platformRole === "family" ? await membershipOf(ctx.user) : null;
    let vendor = null;
    if (ctx.user.platformRole === "vendor") {
      const db = await getDb();
      const rows = await db!
        .select({ vendor: vendors })
        .from(vendorUsers)
        .innerJoin(vendors, eq(vendors.id, vendorUsers.vendorId))
        .where(eq(vendorUsers.userId, ctx.user.id))
        .limit(1);
      vendor = rows[0]?.vendor ?? null;
    }
    return { user: safe, membership: m, vendor };
  }),

  demoAccounts: publicProcedure.query(() => DEMO_ACCOUNTS),

  login: publicProcedure
    .input(z.object({ email: emailSchema, password: z.string().min(1, "Enter your password.") }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const [user] = await db.select().from(users).where(eq(users.email, input.email)).limit(1);
      if (!user) throw new TRPCError({ code: "UNAUTHORIZED", message: "Email or password is not correct." });
      if (user.lockedUntil && user.lockedUntil > new Date()) {
        const mins = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: `Too many attempts. Try again in ${mins} minutes.` });
      }
      const ok = await verifyPassword(input.password, user.passwordHash);
      if (!ok) {
        const failed = user.failedLogins + 1;
        await db
          .update(users)
          .set({ failedLogins: failed, lockedUntil: failed >= 5 ? new Date(Date.now() + 15 * 60000) : null })
          .where(eq(users.id, user.id));
        await logAudit({ userId: user.id, action: "auth.failed", entity: "user", entityId: user.id });
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: failed >= 5 ? "Too many attempts. This account is locked for 15 minutes." : "Email or password is not correct.",
        });
      }
      await db.update(users).set({ failedLogins: 0, lockedUntil: null }).where(eq(users.id, user.id));
      await db.delete(sessions).where(and(eq(sessions.userId, user.id), gt(sessions.expiresAt, new Date())));
      await createSession(user.id, ctx.res, ctx.req, user.platformRole);
      await logAudit({ userId: user.id, action: "auth.login", entity: "user", entityId: user.id });
      return { role: user.platformRole, name: user.name };
    }),

  logout: protectedProcedure.mutation(async ({ ctx }) => {
    await destroySession(ctx.req, ctx.res);
    return { ok: true };
  }),

  signup: publicProcedure
    .input(
      z.object({
        name: z.string().trim().min(2, "Tell us your name."),
        email: emailSchema,
        password: z.string(),
        familyName: z.string().trim().min(2, "Give your family a name, e.g. Rao family."),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const problem = passwordProblem(input.password);
      if (problem) throw new TRPCError({ code: "BAD_REQUEST", message: problem });
      const db = await getDb();
      const [existing] = await db!.select().from(users).where(eq(users.email, input.email)).limit(1);
      if (existing) throw new TRPCError({ code: "CONFLICT", message: "An account with this email already exists. Sign in instead." });
      const [u] = await db!.insert(users).values({
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
        platformRole: "family",
        timeZone: "Asia/Kolkata",
        language: "en",
      });
      const userId = Number(u.insertId);
      const [f] = await db!.insert(families).values({ name: input.familyName, plan: "Care Essential" });
      await db!.insert(memberships).values({ familyId: Number(f.insertId), userId, role: "admin", relationship: "Child" });
      await createSession(userId, ctx.res, ctx.req, "family");
      await logAudit({ userId, familyId: Number(f.insertId), action: "auth.signup", entity: "user", entityId: userId });
      return { ok: true };
    }),

  forgot: publicProcedure.input(z.object({ email: emailSchema })).mutation(async ({ input }) => {
    const db = await getDb();
    const [user] = await db!.select().from(users).where(eq(users.email, input.email)).limit(1);
    if (!user) return { sent: true, demoLink: null };
    const token = randomBytes(24).toString("hex");
    await db!.insert(passwordResets).values({ userId: user.id, token, expiresAt: new Date(Date.now() + 30 * 60000) });
    await logAudit({ userId: user.id, action: "auth.reset_requested", entity: "user", entityId: user.id });
    return { sent: true, demoLink: `/reset-password/${token}` };
  }),

  reset: publicProcedure
    .input(z.object({ token: z.string().min(10), password: z.string() }))
    .mutation(async ({ input }) => {
      const problem = passwordProblem(input.password);
      if (problem) throw new TRPCError({ code: "BAD_REQUEST", message: problem });
      const db = await getDb();
      const [row] = await db!
        .select()
        .from(passwordResets)
        .where(and(eq(passwordResets.token, input.token), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
        .limit(1);
      if (!row) throw new TRPCError({ code: "BAD_REQUEST", message: "This reset link has expired. Ask for a new one." });
      await db!.update(users).set({ passwordHash: await hashPassword(input.password), failedLogins: 0, lockedUntil: null }).where(eq(users.id, row.userId));
      await db!.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, row.id));
      return { ok: true };
    }),

  inviteInfo: publicProcedure.input(z.object({ token: z.string() })).query(async ({ input }) => {
    const db = await getDb();
    const rows = await db!
      .select({ invite: invites, familyName: families.name })
      .from(invites)
      .innerJoin(families, eq(families.id, invites.familyId))
      .where(and(eq(invites.token, input.token), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())))
      .limit(1);
    const row = rows[0];
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "This invitation has expired or was already used." });
    return { email: row.invite.email, familyName: row.familyName, role: row.invite.role };
  }),

  acceptInvite: publicProcedure
    .input(z.object({ token: z.string(), name: z.string().min(2), password: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const problem = passwordProblem(input.password);
      if (problem) throw new TRPCError({ code: "BAD_REQUEST", message: problem });
      const db = await getDb();
      const [invite] = await db!
        .select()
        .from(invites)
        .where(and(eq(invites.token, input.token), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())))
        .limit(1);
      if (!invite) throw new TRPCError({ code: "BAD_REQUEST", message: "This invitation has expired." });
      const [existing] = await db!.select().from(users).where(eq(users.email, invite.email)).limit(1);
      if (existing) throw new TRPCError({ code: "CONFLICT", message: "An account with this email already exists. Sign in instead." });
      const [u] = await db!.insert(users).values({
        name: input.name,
        email: invite.email,
        passwordHash: await hashPassword(input.password),
        platformRole: "family",
      });
      const userId = Number(u.insertId);
      await db!.insert(memberships).values({ familyId: invite.familyId, userId, role: invite.role, relationship: "Relative" });
      await db!.update(invites).set({ acceptedAt: new Date() }).where(eq(invites.id, invite.id));
      await createSession(userId, ctx.res, ctx.req, "family");
      return { ok: true };
    }),

  resetDemo: publicProcedure.mutation(async () => {
    const result = await seedDemoData(true);
    return result;
  }),
});
