/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { families, seniors } from "../../drizzle/schema";
import { hangUp, keypadPress, replyToCall, startSimulatorCall } from "../callEngine";
import { KEYPAD_OPTIONS, FIXTURE_REPLIES, type Language } from "../../shared/scripts";
import { canCallSenior, fmtInZone, IST } from "../domain";

export const simulatorRouter = router({
  seniors: publicProcedure.query(async () => {
    const db = await getDb();
    const rows = await db!
      .select({ senior: seniors, familyName: families.name })
      .from(seniors)
      .innerJoin(families, eq(families.id, seniors.familyId));
    return Promise.all(
      rows.map(async (r) => {
        const check = await canCallSenior(r.senior);
        return {
          slug: r.senior.slug,
          preferredName: r.senior.preferredName,
          language: r.senior.language,
          area: r.senior.area,
          familyName: r.familyName,
          callTime: r.senior.callWindow?.time ?? "09:30",
          allowed: check.allowed,
          reason: check.reason,
          pausedUntil: r.senior.callsPausedUntil ? fmtInZone(r.senior.callsPausedUntil, IST) : null,
        };
      }),
    );
  }),

  senior: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
    const db = await getDb();
    const [row] = await db!
      .select({ senior: seniors, familyName: families.name })
      .from(seniors)
      .innerJoin(families, eq(families.id, seniors.familyId))
      .where(eq(seniors.slug, input.slug))
      .limit(1);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "This parent is not in the simulator." });
    const check = await canCallSenior(row.senior);
    return {
      slug: row.senior.slug,
      preferredName: row.senior.preferredName,
      language: row.senior.language,
      area: row.senior.area,
      familyName: row.familyName,
      callTime: row.senior.callWindow?.time ?? "09:30",
      allowed: check.allowed,
      reason: check.reason,
      pausedUntil: row.senior.callsPausedUntil ? fmtInZone(row.senior.callsPausedUntil, IST) : null,
    };
  }),

  start: publicProcedure.input(z.object({ slug: z.string(), language: z.enum(["kn", "hi", "en"]).optional() })).mutation(async ({ input }) => {
    const db = await getDb();
    const [senior] = await db!.select().from(seniors).where(eq(seniors.slug, input.slug)).limit(1);
    if (!senior) throw new TRPCError({ code: "NOT_FOUND", message: "This parent is not in the simulator." });
    const prompt = await startSimulatorCall(senior, input.language as Language | undefined);
    return {
      ...prompt,
      fixtures: FIXTURE_REPLIES[input.language ?? (senior.language as Language)],
      keypadOptions: KEYPAD_OPTIONS[input.language ?? (senior.language as Language)],
    };
  }),

  reply: publicProcedure
    .input(z.object({ callId: z.number(), text: z.string().min(1, "Say something or pick a suggested reply."), language: z.enum(["kn", "hi", "en"]).optional() }))
    .mutation(async ({ input }) => {
      const prompt = await replyToCall(input.callId, input.text);
      return { ...prompt, fixtures: FIXTURE_REPLIES[input.language ?? "en"], keypadOptions: KEYPAD_OPTIONS[input.language ?? "en"] };
    }),

  keypad: publicProcedure.input(z.object({ callId: z.number(), key: z.string() })).mutation(async ({ input }) => {
    const prompt = await keypadPress(input.callId, input.key);
    return { ...prompt, fixtures: FIXTURE_REPLIES.en, keypadOptions: KEYPAD_OPTIONS.en };
  }),

  hangup: publicProcedure.input(z.object({ callId: z.number() })).mutation(async ({ input }) => {
    await hangUp(input.callId);
    return { ok: true };
  }),
});
