/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { and, desc, eq, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, vendorProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { bookings, families, needs, seniors, vendors } from "../../drizzle/schema";
import { vendorForUser } from "../access";
import { logAudit } from "../auth";

export const vendorRouter = router({
  overview: vendorProcedure.query(async ({ ctx }) => {
    const link = await vendorForUser(ctx.user);
    if (!link) throw new TRPCError({ code: "FORBIDDEN", message: "This account is not linked to a vendor." });
    const db = await getDb();
    const [vendor] = await db!.select().from(vendors).where(eq(vendors.id, link.vendorId)).limit(1);
    const rows = await db!
      .select({ booking: bookings, seniorName: seniors.preferredName, area: seniors.area, familyName: families.name, needKind: needs.kind })
      .from(bookings)
      .innerJoin(seniors, eq(seniors.id, bookings.seniorId))
      .innerJoin(families, eq(families.id, bookings.familyId))
      .leftJoin(needs, eq(needs.id, bookings.needId))
      .where(eq(bookings.vendorId, link.vendorId))
      .orderBy(desc(bookings.slotStart));
    return {
      vendor,
      requests: rows.filter((r) => r.booking.status === "requested"),
      accepted: rows.filter((r) => r.booking.status === "accepted"),
      completed: rows.filter((r) => r.booking.status === "completed" || r.booking.status === "declined" || r.booking.status === "cancelled"),
    };
  }),

  respond: vendorProcedure
    .input(z.object({ bookingId: z.number(), status: z.enum(["accepted", "declined"]) }))
    .mutation(async ({ ctx, input }) => {
      const link = await vendorForUser(ctx.user);
      if (!link) throw new TRPCError({ code: "FORBIDDEN", message: "This account is not linked to a vendor." });
      const db = await getDb();
      const [booking] = await db!
        .select()
        .from(bookings)
        .where(and(eq(bookings.id, input.bookingId), eq(bookings.vendorId, link.vendorId)))
        .limit(1);
      if (!booking) throw new TRPCError({ code: "NOT_FOUND", message: "Booking not found." });
      if (booking.status !== "requested") throw new TRPCError({ code: "BAD_REQUEST", message: "This booking has already been answered." });
      await db!.update(bookings).set({ status: input.status }).where(eq(bookings.id, booking.id));
      await logAudit({ userId: ctx.user.id, familyId: booking.familyId, action: `booking.${input.status}`, entity: "booking", entityId: booking.id, meta: "vendor portal" });
      return { ok: true };
    }),

  complete: vendorProcedure
    .input(z.object({ bookingId: z.number(), note: z.string().trim().min(5, "Add a short visit note.") }))
    .mutation(async ({ ctx, input }) => {
      const link = await vendorForUser(ctx.user);
      if (!link) throw new TRPCError({ code: "FORBIDDEN", message: "This account is not linked to a vendor." });
      const db = await getDb();
      const [booking] = await db!
        .select()
        .from(bookings)
        .where(and(eq(bookings.id, input.bookingId), eq(bookings.vendorId, link.vendorId)))
        .limit(1);
      if (!booking) throw new TRPCError({ code: "NOT_FOUND", message: "Booking not found." });
      if (booking.status !== "accepted") throw new TRPCError({ code: "BAD_REQUEST", message: "Only accepted visits can be completed." });
      await db!.update(bookings).set({ status: "completed", visitNote: input.note, completedAt: new Date() }).where(eq(bookings.id, booking.id));
      if (booking.needId) await db!.update(needs).set({ status: "done" }).where(inArray(needs.id, [booking.needId]));
      await logAudit({ userId: ctx.user.id, familyId: booking.familyId, action: "booking.completed", entity: "booking", entityId: booking.id, meta: "vendor portal" });
      return { ok: true };
    }),
});
