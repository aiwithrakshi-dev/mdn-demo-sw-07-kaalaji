/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({ transformer: superjson });

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async (opts) => {
  const { ctx, next } = opts;
  if (!ctx.user) throw new TRPCError({ code: "UNAUTHORIZED", message: "Please sign in to continue." });
  return next({ ctx: { ...ctx, user: ctx.user } });
});

export const protectedProcedure = t.procedure.use(requireUser);

export const coordinatorProcedure = t.procedure.use(
  t.middleware(async (opts) => {
    const { ctx, next } = opts;
    const role = ctx.user?.platformRole;
    if (!ctx.user || (role !== "coordinator" && role !== "coordinator_lead")) {
      throw new TRPCError({ code: "FORBIDDEN", message: "This area is for care coordinators." });
    }
    return next({ ctx: { ...ctx, user: ctx.user } });
  }),
);

export const adminProcedure = t.procedure.use(
  t.middleware(async (opts) => {
    const { ctx, next } = opts;
    if (!ctx.user || ctx.user.platformRole !== "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: "This area is for the platform admin." });
    }
    return next({ ctx: { ...ctx, user: ctx.user } });
  }),
);

export const vendorProcedure = t.procedure.use(
  t.middleware(async (opts) => {
    const { ctx, next } = opts;
    if (!ctx.user || ctx.user.platformRole !== "vendor") {
      throw new TRPCError({ code: "FORBIDDEN", message: "This area is for verified vendors." });
    }
    return next({ ctx: { ...ctx, user: ctx.user } });
  }),
);
