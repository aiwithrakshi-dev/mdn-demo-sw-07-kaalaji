/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { Link, useParams } from "wouter";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AppShell } from "@/components/shells";
import { Card, EmptyState, ErrorState, LinkButton, MoodChip, PageHeader, Skeleton, StatusPill } from "@/components/kj";
import { CallPlayer } from "@/components/care";
import { fmtDay, useFamily } from "@/hooks/useFamily";

export default function Checkins() {
  const { senior } = useFamily();
  const q = trpc.family.checkins.useQuery({ seniorId: senior?.id ?? 0 }, { enabled: Boolean(senior) });
  return (
    <AppShell title="Check-ins">
      <PageHeader eyebrow="History" title="Every morning, written down" subtitle={`The last sixty check-ins for ${senior?.preferredName ?? "your parent"}. Mood and messages follow the privacy choices on file.`} />
      {q.isLoading ? <Skeleton className="h-96 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {q.data && !q.data.items.length ? <EmptyState icon={<CalendarDays className="size-6" aria-hidden />} title="No check-ins yet" body="The first call will appear here after it is answered." action={<LinkButton href="/phone/lakshmi-rao">Try a call in the simulator</LinkButton>} /> : null}
      <div className="space-y-3">
        {q.data?.items.map((c) => (
          <Link key={c.id} href={`/app/checkins/${c.id}`} className="block">
            <Card className="p-4 transition-colors hover:border-primary">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="type-h3 text-ink">{fmtDay(c.day)}</p>
                  <p className="type-sm text-ink-2">{c.time} · {c.language === "kn" ? "Kannada" : c.language === "hi" ? "Hindi" : "English"} · {c.outcome === "red_flag" ? "Red flag" : c.outcome === "paused" ? "Paused" : "Answered"}</p>
                </div>
                <MoodChip mood={c.mood} />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <StatusPill tone="neutral">Sleep: {c.sleep === "hidden" ? "not shared" : c.sleep}</StatusPill>
                <StatusPill tone="neutral">Food: {c.food === "hidden" ? "not shared" : c.food}</StatusPill>
                {c.redFlags?.length ? <StatusPill tone="urgent">{c.redFlags.length} red flag{c.redFlags.length > 1 ? "s" : ""}</StatusPill> : null}
              </div>
              {c.messageForFamily ? <p className="type-sm mt-2 line-clamp-2 text-ink">“{c.messageForFamily}”</p> : null}
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}

export function CheckinDetail() {
  const { id } = useParams<{ id: string }>();
  const q = trpc.family.checkin.useQuery({ id: Number(id) });
  const c = q.data?.checkin;

  return (
    <AppShell title="Check-in">
      <Link href="/app/checkins" className="type-sm mb-4 inline-flex items-center gap-1 font-semibold text-primary hover:underline"><ArrowLeft className="size-4" aria-hidden /> All check-ins</Link>
      {q.isLoading ? <Skeleton className="h-96 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {c ? (
        <div className="space-y-4">
          <div>
            <p className="eyebrow text-primary">{fmtDay(c.day)} · {c.time}</p>
            <h1 className="type-h1 mt-1 text-ink">{q.data?.senior.preferredName}’s check-in</h1>
          </div>
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-3">
              <MoodChip mood={q.data?.scopes.mood ? c.mood : "unknown"} words={q.data?.scopes.mood ? c.moodReasonWords : null} />
              {c.redFlags?.length ? <StatusPill tone="urgent">{c.redFlags.join(", ")}</StatusPill> : <StatusPill tone="good">No red flags</StatusPill>}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Sleep", q.data?.scopes.mood ? c.sleep : "Not shared"],
                ["Food", q.data?.scopes.mood ? c.food : "Not shared"],
                ["Language", c.language === "kn" ? "Kannada" : c.language === "hi" ? "Hindi" : "English"],
                ["Outcome", c.outcome === "red_flag" ? "Escalated" : c.outcome === "paused" ? "Paused" : "Answered"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-[8px] bg-surface-2 p-3">
                  <dt className="text-[12px] font-semibold text-ink-2">{k}</dt>
                  <dd className="text-[15px] font-semibold capitalize text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {q.data?.scopes.healthNotes && c.problems?.length ? (
              <div className="mt-4">
                <p className="type-label text-ink-2">Mentioned on the call</p>
                <ul className="mt-1 space-y-1">{c.problems.map((p: string) => <li key={p} className="type-sm text-ink">• {p}</li>)}</ul>
              </div>
            ) : null}
            {q.data?.scopes.messages && c.messageForFamily ? (
              <blockquote className="type-body mt-4 rounded-[8px] border-l-4 border-primary bg-primary-soft p-3 text-ink">“{c.messageForFamily}”</blockquote>
            ) : null}
            {q.data?.scopes.mood && c.moodReasonWords ? <p className="type-sm mt-3 text-ink-2">In {q.data.senior.preferredName.split(" ")[0]}’s words: “{c.moodReasonWords}”</p> : null}
          </Card>
          {q.data?.transcriptAllowed ? (
            <CallPlayer transcript={(c.transcript ?? []).map((t: { role: "kaalaji" | "senior"; text: string; step: string; at?: string }) => ({ role: t.role, text: t.text, step: t.step, at: t.at }))} language={c.language} title="Replay this call" />
          ) : (
            <Card className="p-4"><p className="type-sm text-ink-2">Call recordings and replays are turned off for this parent. The written summary above is the complete record.</p></Card>
          )}
          <p className="type-sm text-ink-2">This is a record of what was said, not a medical assessment. If something worries you, call your parent and their doctor.</p>
        </div>
      ) : null}
    </AppShell>
  );
}
