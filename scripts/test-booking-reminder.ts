/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
/**
 * Manual integration check for the day-before booking reminder.
 * Creates an accepted booking two hours from now, runs the reminder tick,
 * asserts one notification per family member, then removes the test rows.
 *
 * Run: pnpm tsx scripts/test-booking-reminder.ts
 */
import { and, eq, like } from "drizzle-orm";
import { getDb } from "../server/db";
import { bookings, memberships, notifications, seniors, vendors } from "../drizzle/schema";
import { bookingReminderTick } from "../server/jobs";

const db = await getDb();
if (!db) throw new Error("Database unavailable");

const [senior] = await db.select().from(seniors).where(eq(seniors.slug, "lakshmi")).limit(1);
if (!senior) throw new Error("Seeded senior not found; reset the demo first.");

const [vendor] = await db.select().from(vendors).where(eq(vendors.name, "Hassan Home Nurses")).limit(1);
if (!vendor) throw new Error("Seeded vendor not found; reset the demo first.");

const start = new Date(Date.now() + 2 * 3600 * 1000);
const end = new Date(start.getTime() + 3600 * 1000);
const [inserted] = await db.insert(bookings).values({
  familyId: senior.familyId,
  vendorId: vendor.id,
  seniorId: senior.id,
  slotStart: start,
  slotEnd: end,
  status: "accepted",
  priceShown: 450,
});
const bookingId = Number(inserted.insertId);
const title = `Visit reminder: Hassan Home Nurses (booking #${bookingId})`;
// MySQL can reuse an auto-increment id after a rolled-back/cleaned test on a
// reset demo. Remove that exact fixture title before asserting idempotency.
await db.delete(notifications).where(eq(notifications.title, title));

try {
  await bookingReminderTick();
  const rows = await db.select().from(notifications).where(eq(notifications.title, title));
  const members = await db.select().from(memberships).where(eq(memberships.familyId, senior.familyId));
  if (rows.length !== members.length) throw new Error(`expected ${members.length} reminders, got ${rows.length}`);
  if (!rows[0].body.includes("₹450")) throw new Error("price missing from reminder: " + rows[0].body);
  console.log(`PASS booking reminder: ${rows.length} family members notified ·`, rows[0].body);

  await bookingReminderTick();
  const again = await db.select().from(notifications).where(eq(notifications.title, title));
  if (again.length !== rows.length) throw new Error("reminder was sent twice");
  console.log("PASS booking reminder is sent once per booking");
} finally {
  await db.delete(notifications).where(and(eq(notifications.familyId, senior.familyId), like(notifications.title, `Visit reminder: Hassan Home Nurses (booking #${bookingId})`)));
  await db.delete(bookings).where(eq(bookings.id, bookingId));
}
process.exit(0);
