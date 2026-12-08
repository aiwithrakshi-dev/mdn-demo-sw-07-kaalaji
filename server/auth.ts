/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, lt } from "drizzle-orm";
import type { Request, Response } from "express";
import { getDb } from "./db";
import { auditLog, sessions, users } from "../drizzle/schema";

const scrypt = promisify(scryptCb);
export const SESSION_COOKIE = "kj_session";
const SESSION_DAYS = 30;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

export async function createSession(userId: number, res: Response, req: Request, role: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const token = randomBytes(32).toString("hex");
  const days = role === "coordinator" || role === "coordinator_lead" || role === "admin" ? 0.5 : SESSION_DAYS;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ userId, tokenHash: sha256(token), expiresAt });
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  const secure = !/^https?:\/\/localhost|^https?:\/\/127\.0\.0\.1/.test(req.headers.origin ?? "") && req.hostname !== "localhost";
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    maxAge: days * 24 * 60 * 60 * 1000,
    path: "/",
  });
  return token;
}

export async function destroySession(req: Request, res: Response) {
  const token = (req as unknown as { cookies?: Record<string, string> }).cookies?.[SESSION_COOKIE];
  const db = await getDb();
  if (token && db) await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  const secure = req.hostname !== "localhost";
  res.clearCookie(SESSION_COOKIE, { path: "/", sameSite: secure ? "none" : "lax", secure });
}

export async function userFromRequest(req: Request) {
  const token = (req as unknown as { cookies?: Record<string, string> }).cookies?.[SESSION_COOKIE];
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return rows[0]?.user ?? null;
}

export async function logAudit(entry: {
  userId?: number | null;
  familyId?: number | null;
  action: string;
  entity: string;
  entityId?: string | number | null;
  meta?: string;
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(auditLog).values({
    userId: entry.userId ?? null,
    familyId: entry.familyId ?? null,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId != null ? String(entry.entityId) : null,
    meta: entry.meta ?? null,
  });
}

export function passwordProblem(password: string): string | null {
  if (password.length < 10) return "Use at least 10 characters.";
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return "Include at least one letter and one number.";
  const common = ["password", "1234567890", "qwerty1234", "demo123456"];
  if (common.some((c) => password.toLowerCase().includes(c))) return "That password is too common. Choose another.";
  return null;
}
