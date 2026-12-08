/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { getDb } from "./db";
import { families, memberships, seniors, vendorUsers, type Senior, type User } from "../drizzle/schema";
import { latestConsent } from "./domain";

export async function membershipOf(user: User) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
  const rows = await db
    .select({ membership: memberships, family: families })
    .from(memberships)
    .innerJoin(families, eq(families.id, memberships.familyId))
    .where(eq(memberships.userId, user.id))
    .limit(1);
  return rows[0] ?? null;
}

export async function requireFamilyUser(user: User) {
  const m = await membershipOf(user);
  if (!m) throw new TRPCError({ code: "FORBIDDEN", message: "This account is not part of a family." });
  return m;
}

export async function assertFamilyAccess(user: User, familyId: number) {
  if (user.platformRole === "admin") return;
  if (user.platformRole === "coordinator" || user.platformRole === "coordinator_lead") {
    const db = await getDb();
    const [fam] = await db!.select().from(families).where(eq(families.id, familyId)).limit(1);
    if (!fam) throw new TRPCError({ code: "NOT_FOUND", message: "Family not found." });
    if (user.platformRole === "coordinator_lead") return;
    if (fam.coordinatorId !== user.id) throw new TRPCError({ code: "NOT_FOUND", message: "Family not found." });
    return;
  }
  const m = await membershipOf(user);
  if (!m || m.membership.familyId !== familyId) throw new TRPCError({ code: "NOT_FOUND", message: "Family not found." });
}

export async function assertSeniorAccess(user: User, seniorId: number): Promise<Senior> {
  const db = await getDb();
  const [senior] = await db!.select().from(seniors).where(eq(seniors.id, seniorId)).limit(1);
  if (!senior) throw new TRPCError({ code: "NOT_FOUND", message: "Parent not found." });
  await assertFamilyAccess(user, senior.familyId);
  return senior;
}

export async function visibleScopes(seniorId: number) {
  return (await latestConsent(seniorId)) ?? { calls: false, recordings: false, mood: false, medicines: false, healthNotes: false, messages: false };
}

export async function vendorForUser(user: User) {
  const db = await getDb();
  const rows = await db!.select().from(vendorUsers).where(eq(vendorUsers.userId, user.id)).limit(1);
  return rows[0] ?? null;
}

export async function familyMembers(familyId: number) {
  const db = await getDb();
  return db!
    .select({
      id: memberships.id,
      userId: memberships.userId,
      role: memberships.role,
      relationship: memberships.relationship,
    })
    .from(memberships)
    .where(and(eq(memberships.familyId, familyId)));
}
