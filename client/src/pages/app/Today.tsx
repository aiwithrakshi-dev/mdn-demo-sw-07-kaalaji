/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { Link } from "wouter";
import { ArrowRight, BellRing, CalendarDays, MessageSquare, Pill, Sun } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AppShell } from "@/components/shells";
import { Button, Card, EmptyState, ErrorState, LinkButton, MoodChip, Skeleton, StatusPill } from "@/components/kj";
import { BookingCard, LitWindow, MoodTrend, TodayCard } from "@/components/care";
import { useFamily } from "@/hooks/useFamily";

export default function Today() {
  const { senior, memberZone, ctx } = useFamily();
  const today = trpc.family.today.useQuery({ seniorId: senior?.id ?? 0 }, { enabled: Boolean(senior) });

  if (ctx.isLoading) {
    return <AppShell title="Today"><div className="space-y-4"><Skeleton className="h-64 w-full" /><Skeleton className="h-32 w-full" /></div></AppShell>;
  }
  if (ctx.error) {
    return <AppShell title="Today"><ErrorState message={ctx.error.message} onRetry={() => ctx.refetch()} /></AppShell>;
  }
  if (!senior) {
    return (
      <AppShell title="Today">
        <EmptyState title="Add your parent to begin" body="Tell us their name, language and area, and we will set up the morning call." action={<LinkButton href="/app/family">Add a parent</LinkButton>} />
      </AppShell>
    );
  }
  const d = today.data;
  const hour = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", hour12: false });
  const greeting = Number(hour) < 12 ? "Good morning" : Number(hour) < 17 ? "Good afternoon" : "Good evening";

  return (
    <AppShell title="Today">
      <div className="mb-5">
        <p className="type-sm flex items-center gap-1.5 text-ink-2"><Sun className="size-4 text-watch" aria-hidden /> {greeting} · {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</p>
        <h1 className="type-h1 mt-1 text-ink">{senior.preferredName.split(" ")[0]}’s morning</h1>
      </div>

      {today.isLoading || !d ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <div className="space-y-4">
          <TodayCard
            data={{
              senior: { id: d.senior.id, preferredName: d.senior.preferredName, area: d.senior.area, slug: d.senior.slug, callsPausedUntil: d.senior.callsPausedUntil },
              checkin: d.checkin ? { id: d.checkin.id, mood: d.checkin.mood, moodReasonWords: d.checkin.moodReasonWords, message: d.checkin.message, time: d.checkin.time, redFlags: d.checkin.redFlags } : null,
              medicines: { visible: d.medicines.visible, taken: d.medicines.taken, scheduled: d.medicines.scheduled },
              message: d.message,
              hiddenMessage: d.hiddenMessage,
              alerts: d.alerts.map((a) => ({ id: a.id, level: a.level, summary: a.summary, status: a.status })),
              bookings: d.bookings.map((b) => ({ id: b.id, vendorName: b.vendorName, status: b.status, slotStart: b.slotStart })),
              trend: d.trend,
            }}
            memberZone={memberZone}
            onView={() => d.checkin && (window.location.href = `/app/checkins/${d.checkin.id}`)}
          />

          <div className="grid grid-cols-2 gap-3">
            <LinkButton href="/app/checkins" variant="secondary" icon={<CalendarDays className="size-4" aria-hidden />}>Check-in history</LinkButton>
            <LinkButton href="/app/messages" variant="secondary" icon={<MessageSquare className="size-4" aria-hidden />}>Send a message</LinkButton>
          </div>

          {d.alerts.length ? (
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="type-h3 flex items-center gap-2 text-ink"><BellRing className="size-5 text-high" aria-hidden /> Needs your attention</p>
                <Link href="/app/alerts" className="type-sm font-semibold text-primary hover:underline">All alerts</Link>
              </div>
              <ul className="mt-3 space-y-2">
                {d.alerts.slice(0, 2).map((a) => (
                  <li key={a.id} className="rounded-[8px] bg-surface-2 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill tone={a.level === "urgent" ? "urgent" : a.level === "high" ? "high" : "watch"}>{a.level === "urgent" ? "Urgent" : a.level === "high" ? "High" : "Watch"}</StatusPill>
                      <span className="type-sm text-ink-2">{new Date(a.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST</span>
                    </div>
                    <p className="type-sm mt-1 text-ink">{a.summary}</p>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="type-h3 flex items-center gap-2 text-ink"><Pill className="size-5 text-primary" aria-hidden /> Medicines today</p>
              <Link href="/app/medicines" className="type-sm font-semibold text-primary hover:underline">Open</Link>
            </div>
            {d.medicines.visible ? (
              <div className="mt-3 space-y-2">
                {d.medicines.items.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-[8px] bg-surface-2 px-3 py-2">
                    <div>
                      <p className="text-[15px] font-semibold text-ink">{m.name} {m.strength}</p>
                      <p className="text-[12px] text-ink-2">{m.times.join(" · ")} · stock {m.stockCount}</p>
                    </div>
                    {m.critical ? <StatusPill tone="watch">Critical medicine</StatusPill> : null}
                  </div>
                ))}
                {!d.medicines.items.length ? <p className="type-sm text-ink-2">No medicines added yet.</p> : null}
              </div>
            ) : (
              <p className="type-sm mt-2 text-ink-2">{d.senior.preferredName.split(" ")[0]} has chosen not to share medicines with the family.</p>
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="type-h3 flex items-center gap-2 text-ink"><CalendarDays className="size-5 text-primary" aria-hidden /> Upcoming visits</p>
              <Link href="/app/needs" className="type-sm font-semibold text-primary hover:underline">Bookings</Link>
            </div>
            <div className="mt-3 space-y-2">
              {d.bookings.length ? d.bookings.map((b) => (
                <BookingCard key={b.id} booking={{ id: b.id, vendorName: b.vendorName, status: b.status, slotStart: b.slotStart }} />
              )) : <p className="type-sm text-ink-2">No visits booked. Your coordinator can arrange a nurse, lab, physio or driver from Needs.</p>}
            </div>
          </Card>

          <Card className="p-4">
            <p className="type-h3 text-ink">Mood this week</p>
            <div className="mt-3"><MoodTrend data={d.trend} /></div>
            <div className="mt-3 flex items-center justify-between">
              <MoodChip mood={d.checkin?.mood ?? "unknown"} words={d.checkin?.moodReasonWords} />
              <Link href="/app/reports" className="type-sm flex items-center gap-1 font-semibold text-primary hover:underline">Weekly report <ArrowRight className="size-4" aria-hidden /></Link>
            </div>
          </Card>

          <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface p-4">
            <LitWindow lit={Boolean(d.checkin)} size={36} />
            <p className="type-sm flex-1 text-ink-2">Every call is a choice. {d.senior.preferredName.split(" ")[0]} can pause the calls, hide a detail, or end a call at any time — and it will be respected.</p>
            <Link href="/app/family" className="type-sm font-semibold text-primary hover:underline">Privacy</Link>
          </div>
        </div>
      )}
    </AppShell>
  );
}
