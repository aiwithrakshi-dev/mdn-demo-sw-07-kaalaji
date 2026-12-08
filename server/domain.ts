/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { and, desc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "./db";
import {
  alertSteps,
  alerts,
  bookings,
  checkins,
  doseEvents,
  families,
  memberships,
  messages,
  needs,
  seniorConsents,
  seniors,
  users,
  vendors,
  type ConsentScopes,
} from "../drizzle/schema";
import { logAudit } from "./auth";

export const IST = "Asia/Kolkata";

export const DEFAULT_SCOPES: ConsentScopes = {
  calls: true,
  recordings: true,
  mood: true,
  medicines: true,
  healthNotes: true,
  messages: true,
};

export function dateKey(d: Date, tz = IST): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function addDays(d: Date, n: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

export function fmtInZone(d: Date | string, tz: string, withZone = true): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: tz,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    ...(withZone ? { timeZoneName: "short" as const } : {}),
  }).format(date);
}

export function fmtDate(d: Date | string, tz = IST): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-IN", { timeZone: tz, day: "numeric", month: "short", year: "numeric" }).format(date);
}

export function fmtDay(d: Date | string, tz = IST): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-IN", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(date);
}

export async function latestConsent(seniorId: number): Promise<ConsentScopes | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select()
    .from(seniorConsents)
    .where(and(eq(seniorConsents.seniorId, seniorId)))
    .orderBy(desc(seniorConsents.givenAt))
    .limit(1);
  const row = rows[0];
  if (!row || row.withdrawnAt) return null;
  return row.scopes ?? null;
}

export async function latestConsentRecord(seniorId: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select()
    .from(seniorConsents)
    .where(and(eq(seniorConsents.seniorId, seniorId)))
    .orderBy(desc(seniorConsents.givenAt))
    .limit(1);
  const row = rows[0];
  if (!row || row.withdrawnAt) return null;
  return row;
}

export type CallCheck = { allowed: boolean; reason: "ok" | "no_consent" | "paused" };

export async function canCallSenior(senior: { id: number; callsPausedUntil: Date | null }): Promise<CallCheck> {
  const consent = await latestConsent(senior.id);
  if (!consent || !consent.calls) return { allowed: false, reason: "no_consent" };
  if (senior.callsPausedUntil && senior.callsPausedUntil > new Date()) return { allowed: false, reason: "paused" };
  return { allowed: true, reason: "ok" };
}

export async function createAlert(input: {
  familyId: number;
  seniorId: number;
  level: "urgent" | "high" | "watch";
  kind: string;
  summary: string;
  sourceRef?: string | null;
  notify?: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [result] = await db.insert(alerts).values({
    familyId: input.familyId,
    seniorId: input.seniorId,
    level: input.level,
    kind: input.kind,
    summary: input.summary,
    sourceRef: input.sourceRef ?? null,
    status: "open",
  });
  const alertId = Number(result.insertId);

  if (input.notify !== false) {
    const senior = (await db.select().from(seniors).where(eq(seniors.id, input.seniorId)).limit(1))[0];
    const family = (await db.select().from(families).where(eq(families.id, input.familyId)).limit(1))[0];
    const members = await db
      .select({ name: users.name, role: memberships.role, email: users.email })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(eq(memberships.familyId, input.familyId));
    const coordinator = family?.coordinatorId
      ? (await db.select().from(users).where(eq(users.id, family.coordinatorId)).limit(1))[0]
      : null;
    const admin = members.find((m) => m.role === "admin");
    const other = members.find((m) => m.role !== "admin");
    const neighbour = senior?.emergencyContacts?.[0];

    const chain: { name: string; role: string; channel: string }[] = [];
    if (coordinator) chain.push({ name: coordinator.name, role: "Care coordinator", channel: "push, SMS" });
    if (admin) chain.push({ name: admin.name, role: "Family admin", channel: "push, WhatsApp" });
    if (other) chain.push({ name: other.name, role: "Family member", channel: "push, SMS" });
    if (input.level === "urgent") {
      chain.push({ name: "Coordinator lead", role: "Escalation lead", channel: "call" });
      if (neighbour) chain.push({ name: neighbour.name, role: "Neighbour", channel: "call" });
    }
    const now = new Date();
    const rows = chain.map((step, i) => ({
      alertId,
      familyId: input.familyId,
      step: i + 1,
      recipientName: step.name,
      recipientRole: step.role,
      channel: step.channel,
      sentAt: i < 2 ? now : null,
      acknowledgedAt: null as Date | null,
    }));
    if (rows.length) await db.insert(alertSteps).values(rows);
  }
  await logAudit({ familyId: input.familyId, action: `alert.${input.level}`, entity: "alert", entityId: alertId, meta: input.kind });
  return alertId;
}

export async function familyContextForUser(userId: number, role: string) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select({ familyId: memberships.familyId, role: memberships.role, relationship: memberships.relationship })
    .from(memberships)
    .where(eq(memberships.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function buildWeeklyReport(familyId: number, seniorId: number, weekStart: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const startKey = dateKey(weekStart);
  const endKey = dateKey(addDays(weekStart, 6));
  const senior = (await db.select().from(seniors).where(eq(seniors.id, seniorId)).limit(1))[0];
  const consent = await latestConsent(seniorId);
  const weekCheckins = await db
    .select()
    .from(checkins)
    .where(and(eq(checkins.seniorId, seniorId), gte(checkins.day, startKey), lte(checkins.day, endKey)))
    .orderBy(checkins.day);
  const weekDoses = await db
    .select()
    .from(doseEvents)
    .where(
      and(
        eq(doseEvents.seniorId, seniorId),
        gte(doseEvents.scheduledAt, weekStart),
        lte(doseEvents.scheduledAt, addDays(weekStart, 7)),
      ),
    );
  const weekAlerts = await db
    .select()
    .from(alerts)
    .where(and(eq(alerts.seniorId, seniorId), gte(alerts.createdAt, weekStart), lte(alerts.createdAt, addDays(weekStart, 7))));
  const weekBookings = await db
    .select({ booking: bookings, vendorName: vendors.name })
    .from(bookings)
    .leftJoin(vendors, eq(vendors.id, bookings.vendorId))
    .where(and(eq(bookings.seniorId, seniorId), gte(bookings.slotStart, weekStart), lte(bookings.slotStart, addDays(weekStart, 7))));
  const weekNeeds = await db
    .select()
    .from(needs)
    .where(and(eq(needs.seniorId, seniorId), gte(needs.createdAt, weekStart), lte(needs.createdAt, addDays(weekStart, 7))));
  const weekMessages = await db
    .select()
    .from(messages)
    .where(
      and(
        eq(messages.seniorId, seniorId),
        eq(messages.direction, "from_senior"),
        gte(messages.createdAt, weekStart),
        lte(messages.createdAt, addDays(weekStart, 7)),
      ),
    );

  const moodCounts = { good: 0, okay: 0, low: 0, unknown: 0 };
  for (const c of weekCheckins) moodCounts[c.mood] += 1;
  const dosesByMedicine: Record<string, { taken: number; missed: number; unsure: number; total: number }> = {};
  for (const d of weekDoses) {
    const key = String(d.medicineId);
    dosesByMedicine[key] = dosesByMedicine[key] ?? { taken: 0, missed: 0, unsure: 0, total: 0 };
    dosesByMedicine[key][d.status] += 1;
    dosesByMedicine[key].total += 1;
  }
  const lowMoodDays = weekCheckins.filter((c) => c.mood === "low").length;
  const summary =
    lowMoodDays >= 3
      ? `${senior?.preferredName ?? "Your parent"} had a gentle, quieter week. Her mood was low on ${lowMoodDays} of ${weekCheckins.length} days, so your coordinator will call her a little more often.`
      : weekCheckins.length === 0
        ? `No check-in calls were answered this week. Your coordinator is following up with ${senior?.preferredName ?? "your parent"}.`
        : `${senior?.preferredName ?? "Your parent"} answered ${weekCheckins.length} of 7 check-in calls and was mostly ${Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0][0] === "unknown" ? "in good spirits" : Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0][0]} this week.`;

  return {
    seniorName: senior?.preferredName ?? "",
    seniorId,
    weekStart: startKey,
    weekEnd: endKey,
    summary,
    checkinsAnswered: weekCheckins.length,
    checkinsScheduled: 7,
    mood: moodCounts,
    moodWords: weekCheckins.filter((c) => c.moodReasonWords).map((c) => ({ day: c.day, mood: c.mood, words: c.moodReasonWords })),
    dosesByMedicine,
    doses: {
      taken: weekDoses.filter((d) => d.status === "taken").length,
      missed: weekDoses.filter((d) => d.status === "missed").length,
      unsure: weekDoses.filter((d) => d.status === "unsure").length,
      total: weekDoses.length,
    },
    alerts: weekAlerts.map((a) => ({ level: a.level, kind: a.kind, summary: a.summary, status: a.status })),
    bookings: weekBookings.map((b) => ({ vendor: b.vendorName ?? "", status: b.booking.status, slot: b.booking.slotStart.toISOString() })),
    needs: weekNeeds.map((n) => ({ kind: n.kind, status: n.status })),
    messages: consent?.messages ? weekMessages.map((m) => m.body) : [],
    coordinatorNote: "Meera spoke to your parent on the phone this week and will keep an eye on the coming days.",
    generatedAt: new Date().toISOString(),
  };
}
