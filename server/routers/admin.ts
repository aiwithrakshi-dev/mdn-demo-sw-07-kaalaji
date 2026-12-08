/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { desc, eq, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import {
  auditLog,
  bookings,
  calls,
  checkins,
  doseEvents,
  families,
  integrations,
  redFlagPhrases,
  seniors,
  users,
  vendors,
} from "../../drizzle/schema";
import { CREDIT } from "../../shared/credits";
import { logAudit } from "../auth";
import { seedDemoData } from "../seed";

export const PLANS = [
  { name: "Care Essential", price: "₹499 / month", features: ["Daily check-in call", "Medicine reminders", "Weekly report", "WhatsApp support"], note: "Demo plan, no billing" },
  { name: "Care Together", price: "₹999 / month", features: ["Everything in Essential", "Alerts that escalate", "Family app for 4 members", "Booking help for nurses and labs"], note: "Demo plan, no billing" },
  { name: "Care Complete", price: "₹1,799 / month", features: ["Everything in Together", "Dedicated coordinator", "Unlimited bookings", "Monthly coordinator call"], note: "Demo plan, no billing" },
];

export const adminRouter = router({
  overview: adminProcedure.query(async () => {
    const db = await getDb();
    const [fam] = await db!.select({ n: sql<number>`count(*)` }).from(families);
    const [sen] = await db!.select({ n: sql<number>`count(*)` }).from(seniors);
    const [cal] = await db!.select({ n: sql<number>`count(*)` }).from(calls);
    const [chk] = await db!.select({ n: sql<number>`count(*)` }).from(checkins);
    const [usr] = await db!.select({ n: sql<number>`count(*)` }).from(users);
    const [ven] = await db!.select({ n: sql<number>`count(*)` }).from(vendors);
    const [bok] = await db!.select({ n: sql<number>`count(*)` }).from(bookings);
    const [dos] = await db!.select({ n: sql<number>`count(*)` }).from(doseEvents);
    return {
      families: Number(fam.n), seniors: Number(sen.n), calls: Number(cal.n), checkins: Number(chk.n),
      users: Number(usr.n), vendors: Number(ven.n), bookings: Number(bok.n), doses: Number(dos.n),
    };
  }),

  plans: adminProcedure.query(() => PLANS),

  scripts: adminProcedure.query(async () => {
    const db = await getDb();
    const { callScripts } = await import("../../drizzle/schema");
    return db!.select().from(callScripts).orderBy(callScripts.language);
  }),

  redFlags: adminProcedure.query(async () => {
    const db = await getDb();
    return db!.select().from(redFlagPhrases).orderBy(redFlagPhrases.language, redFlagPhrases.id);
  }),

  addRedFlag: adminProcedure
    .input(z.object({ language: z.enum(["kn", "hi", "en"]), phrase: z.string().trim().min(2) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      await db!.insert(redFlagPhrases).values({ language: input.language, phrase: input.phrase, level: "urgent" });
      return { ok: true };
    }),

  removeRedFlag: adminProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    const db = await getDb();
    await db!.delete(redFlagPhrases).where(eq(redFlagPhrases.id, input.id));
    return { ok: true };
  }),

  coordinators: adminProcedure.query(async () => {
    const db = await getDb();
    const rows = await db!
      .select({ user: users, familyCount: sql<number>`(select count(*) from families where families.coordinatorId = users.id)` })
      .from(users)
      .where(eq(users.platformRole, "coordinator"));
    const allFamilies = await db!.select().from(families);
    return { coordinators: rows.map((r) => ({ ...r, families: allFamilies.filter((f) => f.coordinatorId === r.user.id) })), families: allFamilies };
  }),

  assignCoordinator: adminProcedure
    .input(z.object({ familyId: z.number(), coordinatorId: z.number().nullable() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      await db!.update(families).set({ coordinatorId: input.coordinatorId }).where(eq(families.id, input.familyId));
      return { ok: true };
    }),

  watermark: adminProcedure.query(() => ({
    credit: CREDIT,
    note: "The watermark and credit come from one constant (shared/credits.ts) and cannot be shortened, hidden or removed.",
  })),

  system: adminProcedure.query(async () => {
    const db = await getDb();
    const integ = await db!.select().from(integrations);
    const recent = await db!.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(20);
    const jobs = [
      { name: "Scheduler: due check-ins and retries", schedule: "every minute", lastRun: "just now" },
      { name: "Escalation timers", schedule: "every minute", lastRun: "just now" },
      { name: "Refill reminders", schedule: "daily 8 am IST", lastRun: "today" },
      { name: "Weekly reports", schedule: "Sunday 7 pm IST", lastRun: "last Sunday" },
    ];
    return { integrations: integ, recent, jobs };
  }),

  setIntegration: adminProcedure
    .input(z.object({ id: z.number(), mode: z.enum(["simulated", "live"]) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      const [row] = await db!.select().from(integrations).where(eq(integrations.id, input.id)).limit(1);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Integration not found." });
      if (input.mode === "live" && !process.env.TELEPHONY_API_KEY) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Live calling needs the owner's telephony credentials. Kaalaji will not pretend to place real calls.",
        });
      }
      await db!.update(integrations).set({ mode: input.mode }).where(eq(integrations.id, row.id));
      await logAudit({ userId: ctx.user.id, action: "integration.updated", entity: "integration", entityId: row.id, meta: input.mode });
      return { ok: true };
    }),

  resetDemo: adminProcedure.mutation(async () => {
    return seedDemoData(true);
  }),
});
