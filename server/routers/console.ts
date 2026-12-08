/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, coordinatorProcedure } from "../_core/trpc";
import { getDb } from "../db";
import {
  alertSteps,
  alerts,
  auditLog,
  bookings,
  calls,
  checkins,
  doseEvents,
  families,
  medicines,
  memberships,
  needs,
  notes,
  seniors,
  seniorConsents,
  tasks,
  users,
  vendors,
  weeklyReports,
} from "../../drizzle/schema";
import { createAlert, dateKey, fmtInZone, IST, latestConsent, latestConsentRecord } from "../domain";
import { logAudit } from "../auth";

async function scopedFamilyIds(userId: number, role: string) {
  const db = await getDb();
  const rows = role === "coordinator_lead"
    ? await db!.select({ id: families.id }).from(families)
    : await db!.select({ id: families.id }).from(families).where(eq(families.coordinatorId, userId));
  return rows.map((r) => r.id);
}

async function assertFamilyInScope(userId: number, role: string, familyId: number) {
  const ids = await scopedFamilyIds(userId, role);
  if (!ids.includes(familyId)) throw new TRPCError({ code: "NOT_FOUND", message: "Family not found in your caseload." });
}

export const consoleRouter = router({
  queues: coordinatorProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    const ids = await scopedFamilyIds(ctx.user.id, ctx.user.platformRole);
    if (!ids.length) return { alerts: [], missed: [], needs: [], bookings: [], stats: { urgent: 0, high: 0, missed: 0, needs: 0 } };
    const alertRows = await db!
      .select({ alert: alerts, seniorName: seniors.preferredName, familyName: families.name })
      .from(alerts)
      .innerJoin(seniors, eq(seniors.id, alerts.seniorId))
      .innerJoin(families, eq(families.id, alerts.familyId))
      .where(and(inArray(alerts.familyId, ids), inArray(alerts.status, ["open", "acknowledged"])))
      .orderBy(desc(alerts.createdAt));
    const steps = alertRows.length
      ? await db!.select().from(alertSteps).where(inArray(alertSteps.alertId, alertRows.map((a) => a.alert.id))).orderBy(alertSteps.step)
      : [];
    const today = dateKey(new Date());
    const seniorRows = await db!
      .select({ senior: seniors, familyName: families.name })
      .from(seniors)
      .innerJoin(families, eq(families.id, seniors.familyId))
      .where(inArray(seniors.familyId, ids));
    const todayCheckins = await db!.select().from(checkins).where(eq(checkins.day, today));
    const missed = seniorRows
      .filter((s) => !todayCheckins.some((c) => c.seniorId === s.senior.id))
      .map((s) => ({
        seniorId: s.senior.id,
        name: s.senior.preferredName,
        familyName: s.familyName,
        area: s.senior.area,
        window: s.senior.callWindow,
        pausedUntil: s.senior.callsPausedUntil,
        language: s.senior.language,
        slug: s.senior.slug,
      }));
    const needRows = await db!
      .select({ need: needs, seniorName: seniors.preferredName, familyName: families.name })
      .from(needs)
      .innerJoin(seniors, eq(seniors.id, needs.seniorId))
      .innerJoin(families, eq(families.id, needs.familyId))
      .where(and(inArray(needs.familyId, ids), inArray(needs.status, ["open"])))
      .orderBy(desc(needs.createdAt));
    const bookingRows = await db!
      .select({ booking: bookings, vendorName: vendors.name, seniorName: seniors.preferredName })
      .from(bookings)
      .innerJoin(vendors, eq(vendors.id, bookings.vendorId))
      .innerJoin(seniors, eq(seniors.id, bookings.seniorId))
      .where(and(inArray(bookings.familyId, ids), inArray(bookings.status, ["requested", "accepted"])))
      .orderBy(bookings.slotStart);
    const open = alertRows.filter((a) => a.alert.status === "open");
    return {
      alerts: alertRows.map((a) => ({ ...a, steps: steps.filter((s) => s.alertId === a.alert.id) })),
      missed,
      needs: needRows,
      bookings: bookingRows,
      stats: {
        urgent: open.filter((a) => a.alert.level === "urgent").length,
        high: open.filter((a) => a.alert.level === "high").length,
        missed: missed.length,
        needs: needRows.length,
      },
    };
  }),

  families: coordinatorProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    const ids = await scopedFamilyIds(ctx.user.id, ctx.user.platformRole);
    if (!ids.length) return [];
    const rows = await db!.select().from(families).where(inArray(families.id, ids));
    const seniorRows = await db!.select().from(seniors).where(inArray(seniors.familyId, ids));
    const memberRows = await db!
      .select({ membership: memberships, name: users.name, email: users.email })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(inArray(memberships.familyId, ids));
    const alertRows = await db!.select().from(alerts).where(and(inArray(alerts.familyId, ids), inArray(alerts.status, ["open", "acknowledged"])));
    return rows.map((f) => ({
      ...f,
      seniors: seniorRows.filter((s) => s.familyId === f.id),
      members: memberRows.filter((m) => m.membership.familyId === f.id),
      openAlerts: alertRows.filter((a) => a.familyId === f.id).length,
    }));
  }),

  family: coordinatorProcedure.input(z.object({ familyId: z.number() })).query(async ({ ctx, input }) => {
    await assertFamilyInScope(ctx.user.id, ctx.user.platformRole, input.familyId);
    const db = await getDb();
    const [family] = await db!.select().from(families).where(eq(families.id, input.familyId)).limit(1);
    if (!family) throw new TRPCError({ code: "NOT_FOUND", message: "Family not found." });
    const [coordinator] = family.coordinatorId
      ? await db!.select({ name: users.name }).from(users).where(eq(users.id, family.coordinatorId)).limit(1)
      : [];
    const seniorRows = await db!.select().from(seniors).where(eq(seniors.familyId, family.id));
    const memberRows = await db!
      .select({ membership: memberships, name: users.name, email: users.email, timeZone: users.timeZone })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(eq(memberships.familyId, family.id));
    const alertRows = await db!.select().from(alerts).where(eq(alerts.familyId, family.id)).orderBy(desc(alerts.createdAt));
    const needRows = await db!.select().from(needs).where(eq(needs.familyId, family.id)).orderBy(desc(needs.createdAt));
    const reportRows = await db!.select().from(weeklyReports).where(eq(weeklyReports.familyId, family.id)).orderBy(desc(weeklyReports.weekStart));
    return { family, coordinatorName: coordinator?.name ?? "Unassigned", seniors: seniorRows, members: memberRows, alerts: alertRows, needs: needRows, reports: reportRows };
  }),

  senior: coordinatorProcedure.input(z.object({ seniorId: z.number() })).query(async ({ ctx, input }) => {
    const db = await getDb();
    const [senior] = await db!.select().from(seniors).where(eq(seniors.id, input.seniorId)).limit(1);
    if (!senior) throw new TRPCError({ code: "NOT_FOUND", message: "Parent not found." });
    await assertFamilyInScope(ctx.user.id, ctx.user.platformRole, senior.familyId);
    const [family] = await db!.select().from(families).where(eq(families.id, senior.familyId)).limit(1);
    const consentRows = await db!.select().from(seniorConsents).where(eq(seniorConsents.seniorId, senior.id)).orderBy(desc(seniorConsents.givenAt));
    const callRows = await db!.select().from(calls).where(eq(calls.seniorId, senior.id)).orderBy(desc(calls.startedAt)).limit(20);
    const checkinRows = await db!.select().from(checkins).where(eq(checkins.seniorId, senior.id)).orderBy(desc(checkins.day)).limit(30);
    const medRows = await db!.select().from(medicines).where(eq(medicines.seniorId, senior.id));
    const doseRows = await db!.select().from(doseEvents).where(and(eq(doseEvents.seniorId, senior.id), gte(doseEvents.scheduledAt, new Date(Date.now() - 7 * 864e5))));
    const alertRows = await db!.select().from(alerts).where(eq(alerts.seniorId, senior.id)).orderBy(desc(alerts.createdAt));
    const steps = alertRows.length ? await db!.select().from(alertSteps).where(inArray(alertSteps.alertId, alertRows.map((a) => a.id))).orderBy(alertSteps.step) : [];
    const noteRows = await db!.select().from(notes).where(eq(notes.seniorId, senior.id)).orderBy(desc(notes.createdAt));
    const taskRows = await db!.select().from(tasks).where(eq(tasks.familyId, senior.familyId)).orderBy(tasks.dueAt);
    const bookingRows = await db!
      .select({ booking: bookings, vendorName: vendors.name })
      .from(bookings)
      .innerJoin(vendors, eq(vendors.id, bookings.vendorId))
      .where(eq(bookings.seniorId, senior.id));
    return {
      senior,
      family,
      consent: await latestConsentRecord(senior.id),
      consentRecords: consentRows,
      calls: callRows,
      checkins: checkinRows,
      medicines: medRows,
      doses: doseRows,
      alerts: alertRows.map((a) => ({ ...a, steps: steps.filter((s) => s.alertId === a.id) })),
      notes: noteRows,
      tasks: taskRows,
      bookings: bookingRows,
    };
  }),

  acknowledgeAlert: coordinatorProcedure.input(z.object({ alertId: z.number() })).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    const [alert] = await db!.select().from(alerts).where(eq(alerts.id, input.alertId)).limit(1);
    if (!alert) throw new TRPCError({ code: "NOT_FOUND", message: "Alert not found." });
    await assertFamilyInScope(ctx.user.id, ctx.user.platformRole, alert.familyId);
    await db!.update(alerts).set({ status: "acknowledged", acknowledgedAt: alert.acknowledgedAt ?? new Date() }).where(eq(alerts.id, alert.id));
    await db!
      .update(alertSteps)
      .set({ acknowledgedAt: new Date() })
      .where(and(eq(alertSteps.alertId, alert.id), eq(alertSteps.recipientName, ctx.user.name)));
    await logAudit({ userId: ctx.user.id, familyId: alert.familyId, action: "alert.acknowledged", entity: "alert", entityId: alert.id });
    return { ok: true };
  }),

  resolveAlert: coordinatorProcedure
    .input(z.object({ alertId: z.number(), note: z.string().trim().min(10, "Write what happened and what was done.") }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      const [alert] = await db!.select().from(alerts).where(eq(alerts.id, input.alertId)).limit(1);
      if (!alert) throw new TRPCError({ code: "NOT_FOUND", message: "Alert not found." });
      await assertFamilyInScope(ctx.user.id, ctx.user.platformRole, alert.familyId);
      await db!
        .update(alerts)
        .set({ status: "resolved", resolvedNote: input.note, resolvedBy: ctx.user.name, resolvedAt: new Date(), acknowledgedAt: alert.acknowledgedAt ?? new Date() })
        .where(eq(alerts.id, alert.id));
      await logAudit({ userId: ctx.user.id, familyId: alert.familyId, action: "alert.resolved", entity: "alert", entityId: alert.id });
      return { ok: true };
    }),

  addNote: coordinatorProcedure
    .input(z.object({ seniorId: z.number(), body: z.string().trim().min(5, "Write a short note.") }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      const [senior] = await db!.select().from(seniors).where(eq(seniors.id, input.seniorId)).limit(1);
      if (!senior) throw new TRPCError({ code: "NOT_FOUND", message: "Parent not found." });
      await assertFamilyInScope(ctx.user.id, ctx.user.platformRole, senior.familyId);
      await db!.insert(notes).values({ familyId: senior.familyId, seniorId: senior.id, author: ctx.user.name, body: input.body });
      return { ok: true };
    }),

  completeTask: coordinatorProcedure.input(z.object({ taskId: z.number(), done: z.boolean() })).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    const [task] = await db!.select().from(tasks).where(eq(tasks.id, input.taskId)).limit(1);
    if (!task) throw new TRPCError({ code: "NOT_FOUND", message: "Task not found." });
    await assertFamilyInScope(ctx.user.id, ctx.user.platformRole, task.familyId);
    await db!.update(tasks).set({ doneAt: input.done ? new Date() : null }).where(eq(tasks.id, task.id));
    return { ok: true };
  }),

  callNow: coordinatorProcedure.input(z.object({ seniorId: z.number() })).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    const [senior] = await db!.select().from(seniors).where(eq(seniors.id, input.seniorId)).limit(1);
    if (!senior) throw new TRPCError({ code: "NOT_FOUND", message: "Parent not found." });
    await assertFamilyInScope(ctx.user.id, ctx.user.platformRole, senior.familyId);
    const consent = await latestConsent(senior.id);
    if (!consent?.calls) throw new TRPCError({ code: "BAD_REQUEST", message: "This parent has not given consent for calls yet." });
    if (senior.callsPausedUntil && senior.callsPausedUntil > new Date()) {
      throw new TRPCError({ code: "BAD_REQUEST", message: `Calls are paused until ${fmtInZone(senior.callsPausedUntil, IST)} at the parent's request.` });
    }
    const [row] = await db!.insert(calls).values({
      familyId: senior.familyId,
      seniorId: senior.id,
      kind: "check_in",
      scheduledAt: new Date(),
      attempts: 1,
      status: "ringing",
      language: senior.language,
      engine: "simulator",
    });
    await logAudit({ userId: ctx.user.id, familyId: senior.familyId, action: "call.requested", entity: "call", entityId: Number(row.insertId) });
    return { simulatorPath: `/phone/${senior.slug}`, callId: Number(row.insertId) };
  }),

  vendors: coordinatorProcedure.query(async () => {
    const db = await getDb();
    return db!.select().from(vendors).orderBy(vendors.verified, vendors.name);
  }),

  verifyVendor: coordinatorProcedure
    .input(z.object({ vendorId: z.number(), verified: z.boolean(), docs: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.platformRole !== "coordinator_lead") throw new TRPCError({ code: "FORBIDDEN", message: "Only a coordinator lead can verify vendors." });
      const db = await getDb();
      await db!
        .update(vendors)
        .set({ verified: input.verified, verificationDocs: input.docs ?? "" })
        .where(eq(vendors.id, input.vendorId));
      await logAudit({ userId: ctx.user.id, action: "vendor.verified", entity: "vendor", entityId: input.vendorId });
      return { ok: true };
    }),

  bookings: coordinatorProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    const ids = await scopedFamilyIds(ctx.user.id, ctx.user.platformRole);
    if (!ids.length) return [];
    return db!
      .select({ booking: bookings, vendorName: vendors.name, vendorKind: vendors.kind, seniorName: seniors.preferredName, familyName: families.name })
      .from(bookings)
      .innerJoin(vendors, eq(vendors.id, bookings.vendorId))
      .innerJoin(seniors, eq(seniors.id, bookings.seniorId))
      .innerJoin(families, eq(families.id, bookings.familyId))
      .where(inArray(bookings.familyId, ids))
      .orderBy(desc(bookings.createdAt));
  }),

  createBooking: coordinatorProcedure
    .input(
      z.object({
        needId: z.number(),
        vendorId: z.number(),
        slotStart: z.string(),
        durationMinutes: z.number().min(30).max(240).default(60),
        priceShown: z.number().min(0),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      const [need] = await db!.select().from(needs).where(eq(needs.id, input.needId)).limit(1);
      if (!need) throw new TRPCError({ code: "NOT_FOUND", message: "Need not found." });
      await assertFamilyInScope(ctx.user.id, ctx.user.platformRole, need.familyId);
      const [vendor] = await db!.select().from(vendors).where(eq(vendors.id, input.vendorId)).limit(1);
      if (!vendor?.verified) throw new TRPCError({ code: "BAD_REQUEST", message: "Only verified vendors can be booked." });
      const start = new Date(input.slotStart);
      const [row] = await db!.insert(bookings).values({
        familyId: need.familyId,
        needId: need.id,
        vendorId: vendor.id,
        seniorId: need.seniorId,
        slotStart: start,
        slotEnd: new Date(start.getTime() + input.durationMinutes * 60000),
        status: "requested",
        priceShown: input.priceShown,
      });
      await db!.update(needs).set({ status: "booked" }).where(eq(needs.id, need.id));
      await logAudit({ userId: ctx.user.id, familyId: need.familyId, action: "booking.created", entity: "booking", entityId: Number(row.insertId) });
      return { id: Number(row.insertId) };
    }),

  updateBooking: coordinatorProcedure
    .input(z.object({ bookingId: z.number(), status: z.enum(["accepted", "declined", "completed", "cancelled"]), note: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      const [booking] = await db!.select().from(bookings).where(eq(bookings.id, input.bookingId)).limit(1);
      if (!booking) throw new TRPCError({ code: "NOT_FOUND", message: "Booking not found." });
      await assertFamilyInScope(ctx.user.id, ctx.user.platformRole, booking.familyId);
      await db!
        .update(bookings)
        .set({
          status: input.status,
          visitNote: input.note ?? booking.visitNote,
          completedAt: input.status === "completed" ? new Date() : booking.completedAt,
        })
        .where(eq(bookings.id, booking.id));
      if (input.status === "completed" && booking.needId) await db!.update(needs).set({ status: "done" }).where(eq(needs.id, booking.needId));
      return { ok: true };
    }),

  reports: coordinatorProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    const ids = await scopedFamilyIds(ctx.user.id, ctx.user.platformRole);
    if (!ids.length) return [];
    return db!
      .select({ report: weeklyReports, seniorName: seniors.preferredName, familyName: families.name })
      .from(weeklyReports)
      .innerJoin(seniors, eq(seniors.id, weeklyReports.seniorId))
      .innerJoin(families, eq(families.id, weeklyReports.familyId))
      .where(inArray(weeklyReports.familyId, ids))
      .orderBy(desc(weeklyReports.weekStart));
  }),

  activity: coordinatorProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    const ids = await scopedFamilyIds(ctx.user.id, ctx.user.platformRole);
    const rows = await db!.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(80);
    return rows.filter((r) => r.familyId === null || ids.includes(r.familyId));
  }),

  calls: coordinatorProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    const ids = await scopedFamilyIds(ctx.user.id, ctx.user.platformRole);
    if (!ids.length) return [];
    return db!
      .select({ call: calls, seniorName: seniors.preferredName, familyName: families.name })
      .from(calls)
      .innerJoin(seniors, eq(seniors.id, calls.seniorId))
      .innerJoin(families, eq(families.id, calls.familyId))
      .where(inArray(calls.familyId, ids))
      .orderBy(desc(calls.scheduledAt))
      .limit(100);
  }),

  stats: coordinatorProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    const ids = await scopedFamilyIds(ctx.user.id, ctx.user.platformRole);
    if (!ids.length) return { families: 0, seniors: 0, answered: 0, total: 0, avgAckMinutes: null as number | null, bookings: 0 };
    const callRows = await db!.select().from(calls).where(inArray(calls.familyId, ids));
    const seniorRows = await db!.select().from(seniors).where(inArray(seniors.familyId, ids));
    const alertRows = await db!.select().from(alerts).where(and(inArray(alerts.familyId, ids), inArray(alerts.level, ["urgent", "high"])));
    const ackTimes = alertRows.filter((a) => a.acknowledgedAt).map((a) => (a.acknowledgedAt!.getTime() - a.createdAt.getTime()) / 60000);
    const bookingRows = await db!.select().from(bookings).where(inArray(bookings.familyId, ids));
    return {
      families: ids.length,
      seniors: seniorRows.length,
      answered: callRows.filter((c) => c.status === "answered").length,
      total: callRows.length,
      avgAckMinutes: ackTimes.length ? Math.round((ackTimes.reduce((s, x) => s + x, 0) / ackTimes.length) * 10) / 10 : null,
      bookings: bookingRows.length,
    };
  }),

  createManualAlert: coordinatorProcedure
    .input(z.object({ seniorId: z.number(), level: z.enum(["urgent", "high", "watch"]), summary: z.string().min(5) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      const [senior] = await db!.select().from(seniors).where(eq(seniors.id, input.seniorId)).limit(1);
      if (!senior) throw new TRPCError({ code: "NOT_FOUND", message: "Parent not found." });
      await assertFamilyInScope(ctx.user.id, ctx.user.platformRole, senior.familyId);
      const id = await createAlert({ familyId: senior.familyId, seniorId: senior.id, level: input.level, kind: "other", summary: input.summary });
      return { id };
    }),
});
