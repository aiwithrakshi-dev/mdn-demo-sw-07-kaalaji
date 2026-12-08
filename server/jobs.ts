/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { and, eq, gte, inArray, isNull, lte } from "drizzle-orm";
import { getDb } from "./db";
import { alertSteps, alerts, bookings, calls, checkins, families, medicines, memberships, notifications, seniors, vendors, weeklyReports } from "../drizzle/schema";
import { addDays, buildWeeklyReport, canCallSenior, createAlert, dateKey, fmtInZone, IST } from "./domain";

let running = false;

function istNow() {
  return new Date(Date.now() + 5.5 * 3600 * 1000);
}

export async function schedulerTick() {
  const db = await getDb();
  if (!db) return;
  const rows = await db.select().from(seniors).where(eq(seniors.status, "active"));
  const today = dateKey(new Date());
  const nowIST = istNow();
  const minutes = nowIST.getUTCHours() * 60 + nowIST.getUTCMinutes();
  const todaysCalls = await db.select().from(calls).where(gte(calls.scheduledAt, new Date(`${today}T00:00:00+05:30`)));
  const todaysCheckins = await db.select().from(checkins).where(eq(checkins.day, today));

  for (const senior of rows) {
    const check = await canCallSenior(senior);
    if (!check.allowed) continue;
    const time = senior.callWindow?.time ?? "09:30";
    const [h, m] = time.split(":").map(Number);
    const dueAt = h * 60 + m;
    if (minutes < dueAt) continue;
    const seniorCalls = todaysCalls.filter((c) => c.seniorId === senior.id);
    if (todaysCheckins.some((c) => c.seniorId === senior.id)) continue;
    const active = seniorCalls.find((c) => c.status === "ringing" || c.status === "in_progress");
    if (!active) {
      const attempts = seniorCalls.filter((c) => c.status === "missed").length;
      if (attempts >= 3) {
        const already = await db
          .select()
          .from(alerts)
          .where(and(eq(alerts.seniorId, senior.id), eq(alerts.kind, "missed_calls"), gte(alerts.createdAt, new Date(`${today}T00:00:00+05:30`))));
        if (!already.length) {
          const yesterday = dateKey(addDays(new Date(), -1));
          const recent = await db.select().from(checkins).where(and(eq(checkins.seniorId, senior.id), eq(checkins.day, yesterday)));
          await createAlert({
            familyId: senior.familyId,
            seniorId: senior.id,
            level: recent.length ? "watch" : "high",
            kind: "missed_calls",
            summary: `Three check-in calls to ${senior.preferredName} went unanswered today. Your coordinator is following up.`,
          });
        }
        continue;
      }
      const lastAttempt = seniorCalls.sort((a, b) => b.scheduledAt.getTime() - a.scheduledAt.getTime())[0];
      if (lastAttempt && Date.now() - lastAttempt.scheduledAt.getTime() < 15 * 60000) continue;
      if (lastAttempt && lastAttempt.status === "ringing") {
        await db.update(calls).set({ status: "missed", endedAt: new Date() }).where(eq(calls.id, lastAttempt.id));
      }
      await db.insert(calls).values({
        familyId: senior.familyId,
        seniorId: senior.id,
        kind: "check_in",
        scheduledAt: new Date(),
        attempts: attempts + 1,
        status: "ringing",
        language: senior.language,
        engine: "simulator",
        transcript: [],
      });
    }
  }
}

export async function escalationTick() {
  const db = await getDb();
  if (!db) return;
  const open = await db.select().from(alerts).where(and(inArray(alerts.status, ["open", "acknowledged"]), inArray(alerts.level, ["urgent", "high"])));
  for (const alert of open) {
    const ageMin = (Date.now() - alert.createdAt.getTime()) / 60000;
    const steps = await db.select().from(alertSteps).where(eq(alertSteps.alertId, alert.id)).orderBy(alertSteps.step);
    for (const step of steps) {
      if (step.sentAt) continue;
      const delay = step.step <= 2 ? 0 : step.step === 3 ? 5 : 10;
      if (ageMin >= delay) {
        await db.update(alertSteps).set({ sentAt: new Date() }).where(eq(alertSteps.id, step.id));
        const family = (await db.select().from(families).where(eq(families.id, alert.familyId)).limit(1))[0];
        const members = await db.select().from(memberships).where(eq(memberships.familyId, alert.familyId));
        for (const member of members) {
          await db.insert(notifications).values({
            familyId: alert.familyId,
            userId: member.userId,
            title: alert.level === "urgent" ? "Urgent alert from Kaalaji" : "A care alert needs you",
            body: `${fmtInZone(alert.createdAt, IST)} · ${alert.summary}`,
          });
        }
        void family;
      }
    }
  }
}

export async function refillTick() {
  const db = await getDb();
  if (!db) return;
  const rows = await db.select().from(medicines);
  for (const med of rows) {
    if (med.stockCount > med.refillThreshold) continue;
    const since = new Date(Date.now() - 20 * 3600 * 1000);
    const existing = await db.select().from(notifications).where(and(eq(notifications.familyId, med.familyId), gte(notifications.createdAt, since)));
    if (existing.some((n) => n.title.includes(med.name))) continue;
    const members = await db.select().from(memberships).where(eq(memberships.familyId, med.familyId));
    const [senior] = await db.select().from(seniors).where(eq(seniors.id, med.seniorId)).limit(1);
    for (const member of members) {
      await db.insert(notifications).values({
        familyId: med.familyId,
        userId: member.userId,
        title: `Refill soon: ${med.name}`,
        body: `${senior?.preferredName ?? "Your parent"} has ${med.stockCount} tablets left. Please arrange a refill from the pharmacy before the strip runs out. Kaalaji reminds; your doctor decides.`,
      });
    }
  }
}

export async function weeklyReportTick() {
  const db = await getDb();
  if (!db) return;
  const nowIST = istNow();
  if (nowIST.getUTCDay() !== 0 || nowIST.getUTCHours() < 19) return;
  const weekStart = addDays(new Date(), -7);
  const rows = await db.select().from(seniors);
  for (const senior of rows) {
    const startKey = dateKey(weekStart);
    const existing = await db
      .select()
      .from(weeklyReports)
      .where(and(eq(weeklyReports.seniorId, senior.id), eq(weeklyReports.weekStart, startKey)));
    if (existing.length) continue;
    const content = await buildWeeklyReport(senior.familyId, senior.id, weekStart);
    await db.insert(weeklyReports).values({ familyId: senior.familyId, seniorId: senior.id, weekStart: content.weekStart, weekEnd: content.weekEnd, content });
  }
}

let lastRefill = 0;
let lastReports = 0;

/**
 * Day-before reminder for an accepted vendor visit. Sent once per booking,
 * to every family member, with the time in IST. No reminder is ever spoken
 * on a check-in call.
 */
export async function bookingReminderTick() {
  const db = await getDb();
  if (!db) return;
  const soon = new Date(Date.now() + 24 * 3600 * 1000);
  const rows = await db
    .select({ booking: bookings, vendorName: vendors.name })
    .from(bookings)
    .innerJoin(vendors, eq(vendors.id, bookings.vendorId))
    .where(and(eq(bookings.status, "accepted"), lte(bookings.slotStart, soon), gte(bookings.slotStart, new Date())));
  for (const { booking, vendorName } of rows) {
    const title = `Visit reminder: ${vendorName} (booking #${booking.id})`;
    const [existing] = await db.select().from(notifications).where(eq(notifications.title, title)).limit(1);
    if (existing) continue;
    const members = await db.select().from(memberships).where(eq(memberships.familyId, booking.familyId));
    const [senior] = await db.select().from(seniors).where(eq(seniors.id, booking.seniorId)).limit(1);
    for (const member of members) {
      await db.insert(notifications).values({
        familyId: booking.familyId,
        userId: member.userId,
        title,
        body: `${vendorName} is booked for ${senior?.preferredName ?? "your parent"} on ${fmtInZone(booking.slotStart, IST)}. Price shown: ₹${booking.priceShown}. The coordinator will confirm after the visit.`,
      });
    }
  }
}

export async function runTick() {
  if (running) return;
  running = true;
  try {
    await schedulerTick();
    await escalationTick();
    await bookingReminderTick();
    if (Date.now() - lastRefill > 6 * 3600 * 1000) {
      lastRefill = Date.now();
      await refillTick();
    }
    if (Date.now() - lastReports > 30 * 60000) {
      lastReports = Date.now();
      await weeklyReportTick();
    }
  } catch (error) {
    console.warn("[jobs] tick failed:", (error as Error).message);
  } finally {
    running = false;
  }
}

export function startJobs() {
  setInterval(runTick, 60_000);
  setTimeout(runTick, 8_000);
  void lte;
  void isNull;
}
