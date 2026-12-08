/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { Link, useParams } from "wouter";
import { ArrowLeft, FileText, RefreshCw } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AppShell } from "@/components/shells";
import { Button, Card, Credit, EmptyState, ErrorState, LinkButton, PageHeader, Skeleton, StatusPill } from "@/components/kj";
import { useFamily } from "@/hooks/useFamily";

export default function Reports() {
  const { senior } = useFamily();
  const q = trpc.family.reports.useQuery();
  const utils = trpc.useUtils();
  const gen = trpc.family.generateReport.useMutation({ onSuccess: (r) => { utils.family.reports.invalidate(); window.location.href = `/app/reports/${r.id}`; } });

  return (
    <AppShell title="Reports">
      <PageHeader
        eyebrow="Weekly reports"
        title="The week, in one page"
        subtitle="A quiet summary of calls, mood, medicines and visits — written for a Sunday evening, not for a clinic."
        actions={<Button variant="secondary" loading={gen.isPending} onClick={() => senior && gen.mutate({ seniorId: senior.id })} icon={<RefreshCw className="size-4" aria-hidden />}>Build this week</Button>}
      />
      {q.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {q.data && !q.data.length ? <EmptyState icon={<FileText className="size-6" aria-hidden />} title="No reports yet" body="A report is written every Sunday at 7 pm IST, or whenever you ask for one." action={<Button onClick={() => senior && gen.mutate({ seniorId: senior.id })}>Build the first report</Button>} /> : null}
      <div className="space-y-3">
        {q.data?.map(({ report, seniorName }) => {
          const c = report.content as { summary?: string; checkinsAnswered?: number };
          return (
            <Link key={report.id} href={`/app/reports/${report.id}`} className="block">
              <Card className="p-4 transition-colors hover:border-primary">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="type-h3 text-ink">{seniorName} · week of {new Date(`${report.weekStart}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</p>
                    <p className="type-sm text-ink-2">{c.checkinsAnswered ?? 0} of 7 check-ins answered</p>
                  </div>
                  <StatusPill tone={(c.checkinsAnswered ?? 0) >= 5 ? "good" : "watch"}>{(c.checkinsAnswered ?? 0) >= 5 ? "A steady week" : "Needs a look"}</StatusPill>
                </div>
                <p className="type-sm mt-2 line-clamp-2 text-ink-2">{c.summary}</p>
              </Card>
            </Link>
          );
        })}
      </div>
    </AppShell>
  );
}

type Content = {
  seniorName?: string; weekStart?: string; weekEnd?: string; summary?: string;
  checkinsAnswered?: number; checkinsScheduled?: number;
  mood?: { good: number; okay: number; low: number; unknown: number } | { hidden: true };
  moodWords?: { day: string; mood: string; words: string }[];
  doses?: { taken: number; missed: number; unsure: number; total: number } | { hidden: true };
  dosesByMedicine?: Record<string, { taken: number; missed: number; unsure: number; total: number }>;
  alerts?: { level: string; kind: string; summary: string; status: string }[];
  bookings?: { vendor: string; status: string; slot: string }[];
  needs?: { kind: string; status: string }[];
  messages?: string[];
  coordinatorNote?: string;
  generatedAt?: string;
};

export function ReportDetail() {
  const { id } = useParams<{ id: string }>();
  const q = trpc.family.report.useQuery({ id: Number(id) });
  const r = q.data;
  const c = (r?.content ?? {}) as Content;
  const mood = c.mood && !("hidden" in (c.mood as object)) ? (c.mood as { good: number; okay: number; low: number; unknown: number }) : null;
  const doses = c.doses && !("hidden" in (c.doses as object)) ? (c.doses as { taken: number; missed: number; unsure: number; total: number }) : null;

  return (
    <AppShell title="Report">
      <Link href="/app/reports" className="type-sm mb-4 inline-flex items-center gap-1 font-semibold text-primary hover:underline"><ArrowLeft className="size-4" aria-hidden /> All reports</Link>
      {q.isLoading ? <Skeleton className="h-96 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {r ? (
        <div className="space-y-4">
          <div>
            <p className="eyebrow text-primary">Week of {new Date(`${r.report.weekStart}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</p>
            <h1 className="type-h1 mt-1 text-ink">{r.seniorName}’s week</h1>
            <p className="type-body mt-2 text-ink-2">{c.summary}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Calls answered", `${c.checkinsAnswered ?? 0} / ${c.checkinsScheduled ?? 7}`],
              ["Doses taken", doses ? `${doses.taken} / ${doses.total}` : "Not shared"],
              ["Alerts", String(c.alerts?.length ?? 0)],
              ["Visits", String(c.bookings?.length ?? 0)],
            ].map(([k, v]) => (
              <Card key={k} className="p-4">
                <p className="text-[12px] font-semibold text-ink-2">{k}</p>
                <p className="type-h2 mt-1 text-ink">{v}</p>
              </Card>
            ))}
          </div>
          {mood ? (
            <Card className="p-5">
              <p className="type-h3 text-ink">Mood</p>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                {[["Good", mood.good, "bg-primary-soft text-primary"], ["Okay", mood.okay, "bg-surface-2 text-ink"], ["Low", mood.low, "bg-watch-soft text-watch"], ["Unknown", mood.unknown, "bg-surface-2 text-ink-2"]].map(([k, v, cls]) => (
                  <div key={String(k)} className={`rounded-[8px] p-3 ${cls}`}>
                    <p className="type-h2">{v as number}</p>
                    <p className="text-[12px] font-semibold">{k as string}</p>
                  </div>
                ))}
              </div>
              {c.moodWords?.length ? (
                <ul className="mt-3 space-y-1">
                  {c.moodWords.slice(0, 5).map((m) => <li key={m.day} className="type-sm text-ink-2">{new Date(`${m.day}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short" })}: “{m.words}”</li>)}
                </ul>
              ) : null}
            </Card>
          ) : (
            <Card className="p-4"><p className="type-sm text-ink-2">Mood details are not shared with the family for this parent.</p></Card>
          )}
          {doses ? (
            <Card className="p-5">
              <p className="type-h3 text-ink">Medicines</p>
              <p className="type-sm mt-1 text-ink-2">{doses.taken} taken · {doses.missed} missed · {doses.unsure} unsure of {doses.total} logged doses.</p>
              {c.dosesByMedicine ? (
                <ul className="mt-3 space-y-1">
                  {Object.entries(c.dosesByMedicine).map(([key, v]) => <li key={key} className="type-sm text-ink">Medicine #{key}: {v.taken}/{v.total} taken</li>)}
                </ul>
              ) : null}
            </Card>
          ) : null}
          {c.alerts?.length ? (
            <Card className="p-5">
              <p className="type-h3 text-ink">Alerts this week</p>
              <ul className="mt-2 space-y-2">
                {c.alerts.map((a, i) => <li key={i} className="rounded-[8px] bg-surface-2 p-3"><StatusPill tone={a.level === "urgent" ? "urgent" : a.level === "high" ? "high" : "watch"}>{a.level === "urgent" ? "Urgent" : a.level === "high" ? "High" : "Watch"}</StatusPill><p className="type-sm mt-1 text-ink">{a.summary}</p></li>)}
              </ul>
            </Card>
          ) : null}
          {c.bookings?.length ? (
            <Card className="p-5">
              <p className="type-h3 text-ink">Visits</p>
              <ul className="mt-2 space-y-1">{c.bookings.map((b, i) => <li key={i} className="type-sm text-ink">{b.vendor} · {new Date(b.slot).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST · {b.status}</li>)}</ul>
            </Card>
          ) : null}
          {c.messages?.length ? (
            <Card className="p-5">
              <p className="type-h3 text-ink">In their words</p>
              <ul className="mt-2 space-y-2">{c.messages.map((m, i) => <li key={i} className="type-body rounded-[8px] border-l-4 border-primary bg-primary-soft p-3 text-ink">“{m}”</li>)}</ul>
            </Card>
          ) : null}
          {c.coordinatorNote ? (
            <Card className="p-5">
              <p className="type-h3 text-ink">A note from your coordinator</p>
              <p className="type-body mt-2 text-ink-2">{c.coordinatorNote}</p>
            </Card>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-line bg-surface p-4">
            <div>
              <p className="type-sm font-semibold text-ink">Kaalaji weekly report</p>
              <p className="type-sm text-ink-2">Generated {c.generatedAt ? `${new Date(c.generatedAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST` : "this week"} · Not a medical record</p>
              <Credit className="mt-1" />
            </div>
            <Button variant="secondary" onClick={() => window.print()}>Print or save as PDF</Button>
          </div>
          <LinkButton href="/app/reports" variant="quiet">Back to reports</LinkButton>
        </div>
      ) : null}
    </AppShell>
  );
}
