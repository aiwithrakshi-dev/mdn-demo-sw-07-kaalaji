/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

export function useFamily() {
  const ctx = trpc.family.context.useQuery(undefined, { staleTime: 20_000 });
  const seniors = ctx.data?.seniors ?? [];
  const [slug, setSlugState] = useState<string>(() => {
    try {
      return localStorage.getItem("kj-senior") ?? "";
    } catch {
      return "";
    }
  });
  const senior = seniors.find((s) => s.slug === slug) ?? seniors[0] ?? null;

  useEffect(() => {
    if (senior && senior.slug !== slug) {
      setSlugState(senior.slug);
      try {
        localStorage.setItem("kj-senior", senior.slug);
      } catch {
        /* storage can be unavailable in private mode */
      }
    }
  }, [senior, slug]);

  const setSlug = (next: string) => {
    setSlugState(next);
    try {
      localStorage.setItem("kj-senior", next);
    } catch {
      /* ignore */
    }
  };

  return {
    ctx,
    family: ctx.data?.family ?? null,
    membership: ctx.data?.membership ?? null,
    members: ctx.data?.members ?? [],
    seniors,
    senior,
    setSlug,
    memberZone: ctx.data?.members?.[0]?.timeZone ?? "Asia/Kolkata",
  };
}

export function fmtDay(day: string) {
  return new Date(`${day}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function fmtTime(at: string | Date) {
  return `${new Date(at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" })} IST`;
}

export function fmtDate(at: string | Date) {
  return new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}
