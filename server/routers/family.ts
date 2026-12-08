/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { randomBytes } from "node:crypto";
import { and, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, protectedProcedure } from "../_core/trpc";
import { getDb } from "../db";
import {
  alerts,
  bookings,
  calls,
  checkins,
  doseEvents,
  families,
  invites,
  medicines,
  memberships,
  messages,
  needs,
  notes,
  seniors,
  users,
  vendors,
  weeklyReports,
} from "../../drizzle/schema";
import { assertSeniorAccess, requireFamilyUser, visibleScopes } from "../access";
import { addDays, buildWeeklyReport, dateKey, fmtDate, fmtInZone, IST, latestConsentRecord } from "../domain";
import { logAudit } from "../auth";

const scopesSchema = z.object({
  calls: z.boolean(),
  recordings: z.boolean(),
  mood: z.boolean(),
  medicines: z.boolean(),
  healthNotes: z.boolean(),
  messages: z.boolean(),
});

export const familyRouter = router({
  context: protectedProcedure.query(async ({ ctx }) => {
    const m = await requireFamilyUser(ctx.user);
    const db = await getDb();
    const seniorRows = await db!.select().from(seniors).where(eq(seniors.familyId, m.membership.familyId));
    const memberRows = await db!
      .select({ membership: memberships, name: users.name, email: users.email, timeZone: users.timeZone })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(eq(memberships.familyId, m.membership.familyId));
    const withConsent = await Promise.all(
      seniorRows.map(async (s) => ({ ...s, consent: await latestConsentRecord(s.id) })),
    );
    return { family: m.family, membership: m.membership, seniors: withConsent, members: memberRows };
  }),

  today: protectedProcedure.input(z.object({ seniorId: z.number() })).query(async ({ ctx, input }) => {
    const senior = await assertSeniorAccess(ctx.user, input.seniorId);
    const scopes = await visibleScopes(senior.id);
    const db = await getDb();
    const today = dateKey(new Date());
    const [checkin] = await db!.select().from(checkins).where(and(eq(checkins.seniorId, senior.id), eq(checkins.day, today))).limit(1);
    const startOfDay = new Date(`${today}T00:00:00+05:30`);
    const todayDoses = await db!
      .select({ dose: doseEvents, medicine: medicines })
      .from(doseEvents)
      .innerJoin(medicines, eq(medicines.id, doseEvents.medicineId))
      .where(and(eq(doseEvents.seniorId, senior.id), gte(doseEvents.scheduledAt, startOfDay)));
    const activeMeds = await db!.select().from(medicines).where(eq(medicines.seniorId, senior.id));
    const openAlerts = await db!
      .select()
      .from(alerts)
      .where(and(eq(alerts.seniorId, senior.id), inArray(alerts.status, ["open", "acknowledged"])))
      .orderBy(desc(alerts.createdAt));
    const [message] = await db!
      .select()
      .from(messages)
      .where(and(eq(messages.seniorId, senior.id), eq(messages.direction, "from_senior")))
      .orderBy(desc(messages.createdAt))
      .limit(1);
    const upcoming = await db!
      .select({ booking: bookings, vendorName: vendors.name })
      .from(bookings)
      .innerJoin(vendors, eq(vendors.id, bookings.vendorId))
      .where(and(eq(bookings.seniorId, senior.id), inArray(bookings.status, ["requested", "accepted"])))
      .orderBy(bookings.slotStart);
    const latest = await db!
      .select()
      .from(checkins)
      .where(eq(checkins.seniorId, senior.id))
      .orderBy(desc(checkins.day))
      .limit(14);

    // Count only doses whose time has arrived, so a 9:30 am check-in never
    // claims the evening tablet was taken before it was due.
    const dueToday = todayDoses.filter((d) => d.dose.scheduledAt.getTime() <= Date.now());
    const takenToday = dueToday.filter((d) => d.dose.status === "taken").length;
    const scheduledToday = dueToday.length || activeMeds.reduce((sum, m) => sum + (m.times?.length ?? 0), 0);
    return {
      senior: {
        id: senior.id,
        slug: senior.slug,
        preferredName: senior.preferredName,
        language: senior.language,
        area: senior.area,
        callsPausedUntil: senior.callsPausedUntil,
      },
      scopes,
      checkin: checkin
        ? {
            id: checkin.id,
            mood: scopes.mood ? checkin.mood : "hidden",
            moodReasonWords: scopes.mood ? checkin.moodReasonWords : null,
            sleep: scopes.mood ? checkin.sleep : "hidden",
            food: scopes.mood ? checkin.food : "hidden",
            problems: scopes.healthNotes ? checkin.problems : [],
            message: scopes.messages ? checkin.messageForFamily : null,
            redFlags: checkin.redFlags,
            time: fmtInZone(checkin.createdAt, IST),
          }
        : null,
      medicines: {
        visible: scopes.medicines,
        taken: takenToday,
        scheduled: scheduledToday,
        items: activeMeds.map((m) => ({
          id: m.id,
          name: m.name,
          strength: m.strength,
          times: m.times,
          critical: m.critical,
          stockCount: m.stockCount,
          refillThreshold: m.refillThreshold,
        })),
        doses: todayDoses.map((d) => ({ medicineId: d.medicine.id, name: d.medicine.name, status: d.dose.status, at: fmtInZone(d.dose.scheduledAt, IST) })),
      },
      alerts: openAlerts,
      message: message && scopes.messages ? { id: message.id, body: message.body, at: fmtInZone(message.createdAt, IST) } : null,
      hiddenMessage: Boolean(message) && !scopes.messages,
      bookings: upcoming.map((b) => ({ ...b.booking, vendorName: b.vendorName })),
      trend: latest
        .slice()
        .reverse()
        .map((c) => ({ day: c.day, mood: scopes.mood ? c.mood : "unknown" })),
    };
  }),

  alerts: protectedProcedure.query(async ({ ctx }) => {
    const m = await requireFamilyUser(ctx.user);
    const db = await getDb();
    const rows = await db!
      .select({ alert: alerts, seniorName: seniors.preferredName })
      .from(alerts)
      .innerJoin(seniors, eq(seniors.id, alerts.seniorId))
      .where(eq(alerts.familyId, m.membership.familyId))
      .orderBy(desc(alerts.createdAt));
    return rows;
  }),

  acknowledgeAlert: protectedProcedure.input(z.object({ alertId: z.number() })).mutation(async ({ ctx, input }) => {
    const m = await requireFamilyUser(ctx.user);
    const db = await getDb();
    const [alert] = await db!.select().from(alerts).where(and(eq(alerts.id, input.alertId), eq(alerts.familyId, m.membership.familyId))).limit(1);
    if (!alert) throw new TRPCError({ code: "NOT_FOUND", message: "Alert not found." });
    await db!.update(alerts).set({ status: alert.status === "open" ? "acknowledged" : alert.status, acknowledgedAt: alert.acknowledgedAt ?? new Date() }).where(eq(alerts.id, alert.id));
    await logAudit({ userId: ctx.user.id, familyId: alert.familyId, action: "alert.acknowledged", entity: "alert", entityId: alert.id });
    return { ok: true };
  }),

  checkins: protectedProcedure.input(z.object({ seniorId: z.number() })).query(async ({ ctx, input }) => {
    const senior = await assertSeniorAccess(ctx.user, input.seniorId);
    const scopes = await visibleScopes(senior.id);
    const db = await getDb();
    const rows = await db!
      .select({ checkin: checkins, language: calls.language, callStatus: calls.status })
      .from(checkins)
      .leftJoin(calls, eq(calls.id, checkins.callId))
      .where(eq(checkins.seniorId, senior.id))
      .orderBy(desc(checkins.day))
      .limit(60);
    return {
      scopes,
      items: rows.map(({ checkin: c, language, callStatus }) => ({
        ...c,
        language: language ?? "en",
        outcome: c.redFlags?.length ? "red_flag" : callStatus === "declined" ? "declined" : "answered",
        mood: scopes.mood ? c.mood : "unknown",
        moodReasonWords: scopes.mood ? c.moodReasonWords : null,
        sleep: scopes.mood ? c.sleep : "unknown",
        food: scopes.mood ? c.food : "unknown",
        problems: scopes.healthNotes ? c.problems : [],
        messageForFamily: scopes.messages ? c.messageForFamily : null,
        time: fmtInZone(c.createdAt, IST),
      })),
    };
  }),

  checkin: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ ctx, input }) => {
    const db = await getDb();
    const [found] = await db!
      .select({ checkin: checkins, call: calls })
      .from(checkins)
      .leftJoin(calls, eq(calls.id, checkins.callId))
      .where(eq(checkins.id, input.id))
      .limit(1);
    if (!found) throw new TRPCError({ code: "NOT_FOUND", message: "Check-in not found." });
    const row = found.checkin;
    const senior = await assertSeniorAccess(ctx.user, row.seniorId);
    const scopes = await visibleScopes(row.seniorId);
    return {
      checkin: {
        ...row,
        transcript: found.call?.transcript ?? null,
        language: found.call?.language ?? "en",
        outcome: row.redFlags?.length ? "red_flag" : found.call?.status === "declined" ? "declined" : "answered",
        time: fmtInZone(row.createdAt, IST),
      },
      senior: { preferredName: senior.preferredName, id: senior.id },
      scopes,
      transcriptAllowed: scopes.recordings,
    };
  }),

  medicines: protectedProcedure.input(z.object({ seniorId: z.number() })).query(async ({ ctx, input }) => {
    const senior = await assertSeniorAccess(ctx.user, input.seniorId);
    const scopes = await visibleScopes(senior.id);
    const db = await getDb();
    const rows = await db!.select().from(medicines).where(eq(medicines.seniorId, senior.id));
    const since = addDays(new Date(), -7);
    const doses = await db!
      .select()
      .from(doseEvents)
      .where(and(eq(doseEvents.seniorId, senior.id), gte(doseEvents.scheduledAt, since)))
      .orderBy(desc(doseEvents.scheduledAt));
    return {
      scopes,
      medicines: rows,
      doses: scopes.medicines ? doses : [],
    };
  }),

  addMedicine: protectedProcedure
    .input(
      z.object({
        seniorId: z.number(),
        name: z.string().trim().min(2, "Write the medicine name as on the prescription."),
        strength: z.string().default(""),
        instructions: z.string().default(""),
        times: z.array(z.string()).min(1, "Add at least one time."),
        startDate: z.string(),
        endDate: z.string().nullable().optional(),
        prescriber: z.string().default(""),
        critical: z.boolean().default(false),
        stockCount: z.number().min(0).default(30),
        refillThreshold: z.number().min(0).default(7),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const senior = await assertSeniorAccess(ctx.user, input.seniorId);
      const m = await requireFamilyUser(ctx.user);
      if (m.membership.role !== "admin" && ctx.user.platformRole === "family") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only a family admin can add medicines." });
      }
      const db = await getDb();
      const [row] = await db!.insert(medicines).values({
        familyId: senior.familyId,
        seniorId: senior.id,
        name: input.name,
        strength: input.strength,
        instructions: input.instructions,
        times: input.times,
        startDate: input.startDate,
        endDate: input.endDate ?? null,
        prescriber: input.prescriber,
        critical: input.critical,
        stockCount: input.stockCount,
        refillThreshold: input.refillThreshold,
      });
      await logAudit({ userId: ctx.user.id, familyId: senior.familyId, action: "medicine.added", entity: "medicine", entityId: Number(row.insertId) });
      return { id: Number(row.insertId) };
    }),

  updateMedicine: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(2),
        strength: z.string(),
        instructions: z.string(),
        times: z.array(z.string()).min(1),
        critical: z.boolean(),
        stockCount: z.number().min(0),
        refillThreshold: z.number().min(0),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      const [med] = await db!.select().from(medicines).where(eq(medicines.id, input.id)).limit(1);
      if (!med) throw new TRPCError({ code: "NOT_FOUND", message: "Medicine not found." });
      const senior = await assertSeniorAccess(ctx.user, med.seniorId);
      const m = await requireFamilyUser(ctx.user);
      if (m.membership.role !== "admin" && ctx.user.platformRole === "family") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only a family admin can edit medicines." });
      }
      await db!
        .update(medicines)
        .set({
          name: input.name,
          strength: input.strength,
          instructions: input.instructions,
          times: input.times,
          critical: input.critical,
          stockCount: input.stockCount,
          refillThreshold: input.refillThreshold,
        })
        .where(eq(medicines.id, med.id));
      await logAudit({ userId: ctx.user.id, familyId: senior.familyId, action: "medicine.updated", entity: "medicine", entityId: med.id });
      return { ok: true };
    }),

  deleteMedicine: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    const [med] = await db!.select().from(medicines).where(eq(medicines.id, input.id)).limit(1);
    if (!med) throw new TRPCError({ code: "NOT_FOUND", message: "Medicine not found." });
    const senior = await assertSeniorAccess(ctx.user, med.seniorId);
    await db!.delete(medicines).where(eq(medicines.id, med.id));
    await logAudit({ userId: ctx.user.id, familyId: senior.familyId, action: "medicine.deleted", entity: "medicine", entityId: med.id });
    return { ok: true };
  }),

  logDose: protectedProcedure
    .input(z.object({ medicineId: z.number(), status: z.enum(["taken", "missed", "unsure"]) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      const [med] = await db!.select().from(medicines).where(eq(medicines.id, input.medicineId)).limit(1);
      if (!med) throw new TRPCError({ code: "NOT_FOUND", message: "Medicine not found." });
      const senior = await assertSeniorAccess(ctx.user, med.seniorId);
      await db!.insert(doseEvents).values({
        familyId: senior.familyId,
        seniorId: senior.id,
        medicineId: med.id,
        scheduledAt: new Date(),
        status: input.status,
        source: "family",
      });
      if (input.status !== "taken" && med.critical) {
        const recent = await db!
          .select()
          .from(doseEvents)
          .where(and(eq(doseEvents.medicineId, med.id), eq(doseEvents.status, "missed"), gte(doseEvents.scheduledAt, addDays(new Date(), -2))));
        if (recent.length >= 2) {
          const { createAlert } = await import("../domain");
          await createAlert({
            familyId: senior.familyId,
            seniorId: senior.id,
            level: "high",
            kind: "missed_critical_dose",
            summary: `${med.name} ${med.strength} was missed ${recent.length} times in two days. Please check in with ${senior.preferredName}.`,
          });
        }
      }
      return { ok: true };
    }),

  needs: protectedProcedure.query(async ({ ctx }) => {
    const m = await requireFamilyUser(ctx.user);
    const db = await getDb();
    const rows = await db!
      .select({ need: needs, seniorName: seniors.preferredName })
      .from(needs)
      .innerJoin(seniors, eq(seniors.id, needs.seniorId))
      .where(eq(needs.familyId, m.membership.familyId))
      .orderBy(desc(needs.createdAt));
    const bookingRows = await db!
      .select({ booking: bookings, vendorName: vendors.name, vendorKind: vendors.kind })
      .from(bookings)
      .innerJoin(vendors, eq(vendors.id, bookings.vendorId))
      .where(eq(bookings.familyId, m.membership.familyId))
      .orderBy(bookings.slotStart);
    return { needs: rows, bookings: bookingRows };
  }),

  createNeed: protectedProcedure
    .input(
      z.object({
        seniorId: z.number(),
        kind: z.enum(["nurse", "lab", "driver", "physio", "groceries", "doctor"]),
        details: z.string().trim().min(5, "Tell the coordinator what is needed."),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const senior = await assertSeniorAccess(ctx.user, input.seniorId);
      const db = await getDb();
      const [row] = await db!.insert(needs).values({
        familyId: senior.familyId,
        seniorId: senior.id,
        kind: input.kind,
        details: input.details,
        requestedBy: ctx.user.name,
        status: "open",
      });
      await logAudit({ userId: ctx.user.id, familyId: senior.familyId, action: "need.created", entity: "need", entityId: Number(row.insertId) });
      return { id: Number(row.insertId) };
    }),

  reports: protectedProcedure.query(async ({ ctx }) => {
    const m = await requireFamilyUser(ctx.user);
    const db = await getDb();
    const rows = await db!
      .select({ report: weeklyReports, seniorName: seniors.preferredName })
      .from(weeklyReports)
      .innerJoin(seniors, eq(seniors.id, weeklyReports.seniorId))
      .where(eq(weeklyReports.familyId, m.membership.familyId))
      .orderBy(desc(weeklyReports.weekStart));
    return rows;
  }),

  report: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ ctx, input }) => {
    const m = await requireFamilyUser(ctx.user);
    const db = await getDb();
    const [row] = await db!
      .select({ report: weeklyReports, seniorName: seniors.preferredName })
      .from(weeklyReports)
      .innerJoin(seniors, eq(seniors.id, weeklyReports.seniorId))
      .where(and(eq(weeklyReports.id, input.id), eq(weeklyReports.familyId, m.membership.familyId)))
      .limit(1);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Report not found." });
    const scopes = await visibleScopes(row.report.seniorId);
    const content = row.report.content as Record<string, unknown>;
    return {
      ...row,
      scopes,
      content: {
        ...content,
        mood: scopes.mood ? content.mood : { hidden: true },
        moodWords: scopes.mood ? content.moodWords : [],
        doses: scopes.medicines ? content.doses : { hidden: true },
        messages: scopes.messages ? content.messages : [],
      },
    };
  }),

  generateReport: protectedProcedure.input(z.object({ seniorId: z.number() })).mutation(async ({ ctx, input }) => {
    const senior = await assertSeniorAccess(ctx.user, input.seniorId);
    const db = await getDb();
    const today = new Date();
    const day = today.getDay();
    const weekStart = addDays(today, -((day + 6) % 7) - 7);
    const content = await buildWeeklyReport(senior.familyId, senior.id, weekStart);
    const [row] = await db!.insert(weeklyReports).values({
      familyId: senior.familyId,
      seniorId: senior.id,
      weekStart: content.weekStart,
      weekEnd: content.weekEnd,
      content,
    });
    return { id: Number(row.insertId) };
  }),

  messages: protectedProcedure.input(z.object({ seniorId: z.number() })).query(async ({ ctx, input }) => {
    const senior = await assertSeniorAccess(ctx.user, input.seniorId);
    const scopes = await visibleScopes(senior.id);
    const db = await getDb();
    const rows = await db!.select().from(messages).where(eq(messages.seniorId, senior.id)).orderBy(desc(messages.createdAt));
    return {
      scopes,
      items: rows.filter((m) => (m.direction === "from_senior" ? scopes.messages : true)).map((m) => ({ ...m, at: fmtInZone(m.createdAt, IST) })),
    };
  }),

  sendMessage: protectedProcedure
    .input(z.object({ seniorId: z.number(), body: z.string().trim().min(2, "Write a short message.") }))
    .mutation(async ({ ctx, input }) => {
      const senior = await assertSeniorAccess(ctx.user, input.seniorId);
      const db = await getDb();
      await db!.insert(messages).values({
        familyId: senior.familyId,
        seniorId: senior.id,
        direction: "to_senior",
        body: input.body,
        authorName: ctx.user.name,
      });
      return { ok: true };
    }),

  family: protectedProcedure.query(async ({ ctx }) => {
    const m = await requireFamilyUser(ctx.user);
    const db = await getDb();
    const memberRows = await db!
      .select({ membership: memberships, name: users.name, email: users.email, timeZone: users.timeZone })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(eq(memberships.familyId, m.membership.familyId));
    const seniorRows = await db!.select().from(seniors).where(eq(seniors.familyId, m.membership.familyId));
    const inviteRows = await db!.select().from(invites).where(eq(invites.familyId, m.membership.familyId));
    const withConsent = await Promise.all(
      seniorRows.map(async (s) => ({ ...s, consent: await latestConsentRecord(s.id), consentRecords: await db!.select().from((await import("../../drizzle/schema")).seniorConsents).where(eq((await import("../../drizzle/schema")).seniorConsents.seniorId, s.id)).orderBy(desc((await import("../../drizzle/schema")).seniorConsents.givenAt)).limit(5) })),
    );
    return { family: m.family, membership: m.membership, members: memberRows, seniors: withConsent, invites: inviteRows };
  }),

  inviteMember: protectedProcedure
    .input(z.object({ email: z.string().email("Enter a valid email."), role: z.enum(["admin", "member"]) }))
    .mutation(async ({ ctx, input }) => {
      const m = await requireFamilyUser(ctx.user);
      if (m.membership.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Only a family admin can invite members." });
      const db = await getDb();
      const token = randomBytes(18).toString("hex");
      await db!.insert(invites).values({
        familyId: m.membership.familyId,
        email: input.email.toLowerCase(),
        role: input.role,
        token,
        expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      });
      await logAudit({ userId: ctx.user.id, familyId: m.membership.familyId, action: "invite.created", entity: "invite", entityId: token.slice(0, 8) });
      return { link: `/invite/${token}` };
    }),

  removeMember: protectedProcedure.input(z.object({ membershipId: z.number() })).mutation(async ({ ctx, input }) => {
    const m = await requireFamilyUser(ctx.user);
    if (m.membership.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Only a family admin can remove members." });
    const db = await getDb();
    const [row] = await db!.select().from(memberships).where(and(eq(memberships.id, input.membershipId), eq(memberships.familyId, m.membership.familyId))).limit(1);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Member not found." });
    if (row.role === "admin") throw new TRPCError({ code: "BAD_REQUEST", message: "A family needs at least one admin." });
    await db!.delete(memberships).where(eq(memberships.id, row.id));
    return { ok: true };
  }),

  updatePrivacy: protectedProcedure
    .input(z.object({ seniorId: z.number(), scopes: scopesSchema }))
    .mutation(async ({ ctx, input }) => {
      const senior = await assertSeniorAccess(ctx.user, input.seniorId);
      const m = await requireFamilyUser(ctx.user);
      if (m.membership.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Only a family admin can record privacy choices." });
      const db = await getDb();
      const { seniorConsents } = await import("../../drizzle/schema");
      await db!.insert(seniorConsents).values({
        seniorId: senior.id,
        familyId: senior.familyId,
        scopes: input.scopes,
        givenBy: "senior",
        evidence: `Recorded in the family app by ${ctx.user.name} on ${fmtDate(new Date())} at ${fmtInZone(new Date(), IST)}, with ${senior.preferredName}'s agreement.`,
        givenAt: new Date(),
      });
      await logAudit({ userId: ctx.user.id, familyId: senior.familyId, action: "consent.updated", entity: "senior", entityId: senior.id });
      return { ok: true };
    }),

  updateSenior: protectedProcedure
    .input(
      z.object({
        seniorId: z.number(),
        callWindow: z.object({ start: z.string(), end: z.string(), time: z.string() }),
        emergencyContacts: z.array(z.object({ name: z.string().min(1), relation: z.string(), phone: z.string().min(5) })),
        healthNotes: z.string(),
        callsPausedUntil: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const senior = await assertSeniorAccess(ctx.user, input.seniorId);
      const db = await getDb();
      await db!
        .update(seniors)
        .set({
          callWindow: input.callWindow,
          emergencyContacts: input.emergencyContacts,
          healthNotes: input.healthNotes,
          callsPausedUntil: input.callsPausedUntil ? new Date(input.callsPausedUntil) : null,
        })
        .where(eq(seniors.id, senior.id));
      await logAudit({ userId: ctx.user.id, familyId: senior.familyId, action: "senior.updated", entity: "senior", entityId: senior.id });
      return { ok: true };
    }),

  addSenior: protectedProcedure
    .input(
      z.object({
        preferredName: z.string().trim().min(2, "What does your parent like to be called?"),
        fullName: z.string().trim().min(2),
        age: z.number().min(40).max(110),
        language: z.enum(["kn", "hi", "en"]),
        phone: z.string().min(6),
        area: z.string().min(2),
        callTime: z.string(),
        emergencyName: z.string().min(2),
        emergencyPhone: z.string().min(6),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const m = await requireFamilyUser(ctx.user);
      const db = await getDb();
      const slug = `${input.preferredName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randomBytes(2).toString("hex")}`;
      const [row] = await db!.insert(seniors).values({
        familyId: m.membership.familyId,
        slug,
        preferredName: input.preferredName,
        fullName: input.fullName,
        age: input.age,
        language: input.language,
        phone: input.phone,
        area: input.area,
        callWindow: { start: input.callTime, end: input.callTime, time: input.callTime },
        emergencyContacts: [{ name: input.emergencyName, relation: "Emergency contact", phone: input.emergencyPhone }],
        healthNotes: "",
        status: "active",
      });
      await logAudit({ userId: ctx.user.id, familyId: m.membership.familyId, action: "senior.added", entity: "senior", entityId: Number(row.insertId) });
      return { id: Number(row.insertId), slug };
    }),

  updateSettings: protectedProcedure
    .input(z.object({ name: z.string().min(2), timeZone: z.string().min(3), language: z.enum(["kn", "hi", "en"]) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      await db!.update(users).set({ name: input.name, timeZone: input.timeZone, language: input.language }).where(eq(users.id, ctx.user.id));
      return { ok: true };
    }),

  notes: protectedProcedure.input(z.object({ seniorId: z.number() })).query(async ({ ctx, input }) => {
    const senior = await assertSeniorAccess(ctx.user, input.seniorId);
    const scopes = await visibleScopes(senior.id);
    if (!scopes.healthNotes && ctx.user.platformRole === "family") return [];
    const db = await getDb();
    return db!.select().from(notes).where(eq(notes.seniorId, senior.id)).orderBy(desc(notes.createdAt));
  }),

  summaryCounts: protectedProcedure.query(async ({ ctx }) => {
    const m = await requireFamilyUser(ctx.user);
    const db = await getDb();
    const familySeniors = await db!.select({ id: seniors.id }).from(seniors).where(eq(seniors.familyId, m.membership.familyId));
    const ids = familySeniors.map((s) => s.id);
    if (!ids.length) return { openAlerts: 0 };
    const open = await db!.select().from(alerts).where(and(inArray(alerts.seniorId, ids), inArray(alerts.status, ["open", "acknowledged"])));
    return { openAlerts: open.length };
  }),
});
