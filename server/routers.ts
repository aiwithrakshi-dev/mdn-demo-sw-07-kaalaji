/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { SESSION_COOKIE } from "./auth";
import { authRouter } from "./routers/auth";
import { familyRouter } from "./routers/family";
import { consoleRouter } from "./routers/console";
import { vendorRouter } from "./routers/vendor";
import { adminRouter } from "./routers/admin";
import { simulatorRouter } from "./routers/simulator";

export const appRouter = router({
  system: systemRouter,
  auth: authRouter,
  family: familyRouter,
  console: consoleRouter,
  vendor: vendorRouter,
  admin: adminRouter,
  simulator: simulatorRouter,
  legacyAuth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(SESSION_COOKIE, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
});

export type AppRouter = typeof appRouter;
