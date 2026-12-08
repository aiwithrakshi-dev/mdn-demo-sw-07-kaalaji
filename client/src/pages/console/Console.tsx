/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useState } from "react";
import { Link, useParams } from "wouter";
import { AlertTriangle, ArrowLeft, BellRing, CalendarClock, CheckCircle2, ClipboardList, PhoneCall, PhoneMissed, Stethoscope, Store } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { ConsoleShell } from "@/components/shells";
import { Button, Card, EmptyState, ErrorState, Field, Input, LinkButton, Modal, PageHeader, Skeleton, StatusPill, Tabs, Textarea } from "@/components/kj";
import { AlertCard, BookingCard, CallPlayer, EscalationChain, NeedCard } from "@/components/care";
import { fmtDate, fmtTime } from "@/hooks/useFamily";

function Stat({ label, value, tone = "text-ink", hint }: { label: string; value: string | number; tone?: string; hint?: string }) {
  return (
    <Card className="p-4">
      <p className="text-[13px] font-semibold text-ink-2">{label}</p>
      <p className={`type-figure mt-1 ${tone}`}>{value}</p>
      {hint ? <p className="type-sm text-ink-2">{hint}</p> : null}
    </Card>
  );
}

export function Queues() {
  const q = trpc.console.queues.useQuery();
  const stats = trpc.console.stats.useQuery();
  const utils = trpc.useUtils();
  const [tab, setTab] = useState<"alerts" | "missed" | "needs" | "bookings">("alerts");
  const [resolving, setResolving] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ack = trpc.console.acknowledgeAlert.useMutation({ onSuccess: () => utils.console.queues.invalidate() });
  const resolve = trpc.console.resolveAlert.useMutation({
    onSuccess: () => { setResolving(null); setNote(""); utils.console.queues.invalidate(); },
    onError: (e) => setError(e.message),
  });
  const callNow = trpc.console.callNow.useMutation({ onSuccess: (r) => (window.location.href = r.simulatorPath) });

  const s = q.data;
  return (
    <ConsoleShell>
      <PageHeader eyebrow="Coordinator console" title="Today’s queues" subtitle="Alerts, missed check-ins, needs and visits across your caseload. Work the top row first." actions={<LinkButton href="/console/families" variant="secondary">All families</LinkButton>} />
      {q.isLoading || stats.isLoading ? <Skeleton className="h-72 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {s ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Urgent alerts" value={s.stats.urgent} tone={s.stats.urgent ? "text-urgent" : "text-ink"} hint="Call the family first" />
            <Stat label="High alerts" value={s.stats.high} tone={s.stats.high ? "text-high" : "text-ink"} hint="Acknowledge within 30 min" />
            <Stat label="Missed check-ins" value={s.stats.missed} tone={s.stats.missed ? "text-watch" : "text-ink"} hint="Today, not yet answered" />
            <Stat label="Open needs" value={s.stats.needs} hint="Awaiting a vendor" />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Families" value={stats.data?.families ?? "–"} />
            <Stat label="Calls answered" value={`${stats.data?.answered ?? 0} / ${stats.data?.total ?? 0}`} />
            <Stat label="Median alert ack." value={stats.data?.avgAckMinutes != null ? `${stats.data.avgAckMinutes} min` : "–"} />
          </div>

          <Tabs
            label="Queues"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: "alerts", label: "Alerts", count: s.alerts.length },
              { id: "missed", label: "Missed calls", count: s.missed.length },
              { id: "needs", label: "Needs", count: s.needs.length },
              { id: "bookings", label: "Bookings", count: s.bookings.length },
            ]}
          />

          {tab === "alerts" ? (
            <div className="grid gap-3 xl:grid-cols-2">
              {s.alerts.map(({ alert, seniorName, familyName, steps }) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  seniorName={`${seniorName} · ${familyName}`}
                  steps={steps}
                  onAcknowledge={() => ack.mutate({ alertId: alert.id })}
                  onResolve={(n) => resolve.mutate({ alertId: alert.id, note: n })}
                  busy={ack.isPending || resolve.isPending}
                />
              ))}
              {!s.alerts.length ? <EmptyState icon={<CheckCircle2 className="size-6" aria-hidden />} title="No open alerts" body="Every alert has been resolved. New ones will appear here within a minute of a missed call or red flag." /> : null}
            </div>
          ) : null}

          {tab === "missed" ? (
            <Card className="overflow-x-auto p-0">
              <table className="w-full min-w-[680px] text-left">
                <thead className="border-b border-line bg-surface-2"><tr>{["Parent", "Family", "Area", "Window", "Language", ""].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-semibold text-ink-2">{h}</th>)}</tr></thead>
                <tbody>
                  {s.missed.map((m) => (
                    <tr key={m.seniorId} className="border-b border-line/60">
                      <td className="px-4 py-3"><Link href={`/console/seniors/${m.seniorId}`} className="font-semibold text-ink hover:text-primary">{m.name}</Link></td>
                      <td className="px-4 py-3 text-[15px] text-ink-2">{m.familyName}</td>
                      <td className="px-4 py-3 text-[15px] text-ink-2">{m.area}</td>
                      <td className="px-4 py-3 text-[15px] text-ink-2">{m.window?.time ?? "–"} IST</td>
                      <td className="px-4 py-3 text-[15px] text-ink-2">{m.language === "kn" ? "Kannada" : m.language === "hi" ? "Hindi" : "English"}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="secondary" onClick={() => callNow.mutate({ seniorId: m.seniorId })} loading={callNow.isPending} icon={<PhoneCall className="size-4" aria-hidden />}>Call now</Button>
                          <LinkButton href={`/console/seniors/${m.seniorId}`} size="sm" variant="quiet">Open</LinkButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!s.missed.length ? <div className="p-6"><EmptyState icon={<PhoneMissed className="size-6" aria-hidden />} title="Everyone has checked in" body="All parents in your caseload answered today." /></div> : null}
            </Card>
          ) : null}

          {tab === "needs" ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {s.needs.map(({ need, seniorName, familyName }) => (
                <NeedCard key={need.id} need={need} seniorName={`${seniorName} · ${familyName}`} action={<LinkButton href="/console/bookings" size="sm" variant="secondary">Book a vendor</LinkButton>} />
              ))}
              {!s.needs.length ? <EmptyState icon={<ClipboardList className="size-6" aria-hidden />} title="No open needs" body="Families can raise a need from the family app; it will appear here for you to arrange." /> : null}
            </div>
          ) : null}

          {tab === "bookings" ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {s.bookings.map(({ booking, vendorName, seniorName }) => (
                <BookingCard key={booking.id} booking={{ ...booking, vendorName, seniorName }} action={<LinkButton href="/console/bookings" size="sm" variant="secondary">Manage</LinkButton>} />
              ))}
              {!s.bookings.length ? <EmptyState icon={<Store className="size-6" aria-hidden />} title="No open bookings" body="Bookings waiting for a vendor or a visit will appear here." /> : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <Modal
        open={resolving !== null}
        onClose={() => setResolving(null)}
        title="Resolve this alert"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setResolving(null)}>Cancel</Button><Button loading={resolve.isPending} onClick={() => { setError(null); if (resolving) resolve.mutate({ alertId: resolving, note }); }}>Resolve alert</Button></div>}
      >
        <Field label="What happened, and what was done?" htmlFor="resolve-note" hint="At least ten characters. The family sees this note.">
          <Textarea id="resolve-note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Spoke to Lakshmi at 10:05. She had slept late; no fall. Neighbour Rekha will visit at noon." />
        </Field>
        {error ? <p role="alert" className="mt-2 rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{error}</p> : null}
      </Modal>
    </ConsoleShell>
  );
}

export function Families() {
  const q = trpc.console.families.useQuery();
  return (
    <ConsoleShell>
      <PageHeader eyebrow="Caseload" title="Families" subtitle="Each family has a named coordinator and a backup. Open a family to see parents, members and the week." />
      {q.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {q.data?.map((f) => (
          <Card key={f.id} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="type-h3 text-ink">{f.name}</p>
                <p className="type-sm text-ink-2">{f.plan} · {f.members.length} member{f.members.length > 1 ? "s" : ""}</p>
              </div>
              {f.openAlerts ? <StatusPill tone="high">{f.openAlerts} open</StatusPill> : <StatusPill tone="good">Quiet</StatusPill>}
            </div>
            <div className="mt-3 flex-1 space-y-2">
              {f.seniors.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-[8px] bg-surface-2 px-3 py-2">
                  <div>
                    <p className="text-[15px] font-semibold text-ink">{s.preferredName}</p>
                    <p className="text-[12px] text-ink-2">{s.area} · {s.language === "kn" ? "Kannada" : s.language === "hi" ? "Hindi" : "English"}</p>
                  </div>
                  <Link href={`/console/seniors/${s.id}`} className="text-[13px] font-semibold text-primary hover:underline">Open</Link>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between">
              <Link href={`/console/families/${f.id}`} className="type-sm font-semibold text-primary hover:underline">Family file</Link>
              <span className="type-sm text-ink-2">{f.members.map((m) => m.name.split(" ")[0]).join(", ")}</span>
            </div>
          </Card>
        ))}
      </div>
    </ConsoleShell>
  );
}

export function FamilyDetail() {
  const { id } = useParams<{ id: string }>();
  const q = trpc.console.family.useQuery({ familyId: Number(id) });
  const callNow = trpc.console.callNow.useMutation({ onSuccess: (r) => (window.location.href = r.simulatorPath) });
  const d = q.data;
  return (
    <ConsoleShell>
      <Link href="/console/families" className="type-sm mb-4 inline-flex items-center gap-1 font-semibold text-primary hover:underline"><ArrowLeft className="size-4" aria-hidden /> All families</Link>
      {q.isLoading ? <Skeleton className="h-72 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {d ? (
        <div className="space-y-5">
          <PageHeader eyebrow={d.family.plan} title={d.family.name} subtitle={`Coordinator: ${d.coordinatorName ?? "Unassigned"} · ${d.seniors.length} parent${d.seniors.length > 1 ? "s" : ""} · ${d.members.length} members`} />
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <p className="type-h3 text-ink">Parents</p>
              <div className="mt-3 space-y-2">
                {d.seniors.map((s) => (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-surface-2 p-3">
                    <div>
                      <Link href={`/console/seniors/${s.id}`} className="font-semibold text-ink hover:text-primary">{s.preferredName}</Link>
                      <p className="text-[13px] text-ink-2">{s.area} · {s.age} · {s.language === "kn" ? "Kannada" : s.language === "hi" ? "Hindi" : "English"} · {s.callWindow?.time ?? "–"} IST</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => callNow.mutate({ seniorId: s.id })} icon={<PhoneCall className="size-4" aria-hidden />}>Call</Button>
                      <LinkButton href={`/console/seniors/${s.id}`} size="sm" variant="quiet">File</LinkButton>
                    </div>
                  </div>
                ))}
              </div>
              <p className="type-h3 mt-5 text-ink">Members</p>
              <ul className="mt-2 space-y-1">
                {d.members.map((m) => <li key={m.membership.id} className="type-sm flex flex-wrap items-center justify-between gap-2 rounded-[8px] px-2 py-1.5 text-ink"><span>{m.name} · {m.email}</span><span className="text-ink-2">{m.timeZone} · {m.membership.role}</span></li>)}
              </ul>
            </Card>
            <Card className="p-5">
              <p className="type-h3 text-ink">This week</p>
              <dl className="mt-3 space-y-2">
                {[["Open alerts", d.alerts.filter((a) => a.status !== "resolved").length], ["Open needs", d.needs.filter((n) => n.status === "open").length], ["Reports", d.reports.length]].map(([k, v]) => (
                  <div key={String(k)} className="flex justify-between rounded-[8px] bg-surface-2 px-3 py-2"><dt className="text-[14px] text-ink-2">{k}</dt><dd className="font-semibold text-ink">{v}</dd></div>
                ))}
              </dl>
              <p className="type-h3 mt-4 text-ink">Recent reports</p>
              <ul className="mt-2 space-y-1">{d.reports.slice(0, 4).map((r) => <li key={r.id} className="type-sm text-ink-2">{d.seniors.find((s) => s.id === r.seniorId)?.preferredName ?? "Parent"} · week of {new Date(`${r.weekStart}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</li>)}</ul>
            </Card>
          </div>
          <div>
            <h2 className="type-h2 mb-3 text-ink">Alerts</h2>
            <div className="grid gap-3 xl:grid-cols-2">
              {d.alerts.slice(0, 6).map((a) => <AlertCard key={a.id} alert={a} seniorName={d.seniors.find((s) => s.id === a.seniorId)?.preferredName} showChain={false} />)}
              {!d.alerts.length ? <p className="type-sm text-ink-2">No alerts for this family yet.</p> : null}
            </div>
          </div>
        </div>
      ) : null}
    </ConsoleShell>
  );
}

export function SeniorDetail() {
  const { id } = useParams<{ id: string }>();
  const q = trpc.console.senior.useQuery({ seniorId: Number(id) });
  const utils = trpc.useUtils();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<{ role: "kaalaji" | "senior"; text: string; step: string; at?: string }[] | null>(null);
  const addNote = trpc.console.addNote.useMutation({ onSuccess: () => { setNote(""); utils.console.senior.invalidate(); }, onError: (e) => setError(e.message) });
  const ack = trpc.console.acknowledgeAlert.useMutation({ onSuccess: () => utils.console.senior.invalidate() });
  const task = trpc.console.completeTask.useMutation({ onSuccess: () => utils.console.senior.invalidate() });
  const callNow = trpc.console.callNow.useMutation({ onSuccess: (r) => (window.location.href = r.simulatorPath) });
  const d = q.data;

  return (
    <ConsoleShell>
      <Link href={d ? `/console/families/${d.family.id}` : "/console/families"} className="type-sm mb-4 inline-flex items-center gap-1 font-semibold text-primary hover:underline"><ArrowLeft className="size-4" aria-hidden /> Back to the family</Link>
      {q.isLoading ? <Skeleton className="h-72 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {d ? (
        <div className="space-y-5">
          <PageHeader
            eyebrow={`${d.family.name} · ${d.senior.area}`}
            title={d.senior.preferredName}
            subtitle={`${d.senior.age} years · ${d.senior.language === "kn" ? "Kannada" : d.senior.language === "hi" ? "Hindi" : "English"} · call at ${d.senior.callWindow?.time ?? "–"} IST · ${d.senior.phone}`}
            actions={<><Button onClick={() => callNow.mutate({ seniorId: d.senior.id })} icon={<PhoneCall className="size-4" aria-hidden />} loading={callNow.isPending}>Call now</Button><LinkButton href={`/phone/${d.senior.slug}`} variant="secondary">Simulator</LinkButton></>}
          />
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="p-5">
              <p className="type-h3 text-ink">Consent</p>
              {d.consent ? (
                <>
                  <StatusPill tone="good" className="mt-2">Calls allowed</StatusPill>
                  <ul className="mt-3 space-y-1">
                    {Object.entries(d.consent.scopes as Record<string, boolean>).map(([k, v]) => <li key={k} className="type-sm flex justify-between text-ink"><span className="capitalize">{k}</span><span className={v ? "text-primary" : "text-ink-2"}>{v ? "shared" : "private"}</span></li>)}
                  </ul>
                  <p className="type-sm mt-2 text-ink-2">Given by {d.consent.givenBy} on {fmtDate(d.consent.givenAt)}. {d.consent.evidence}</p>
                </>
              ) : <p className="type-sm mt-2 text-ink-2">No consent recorded. Calls are blocked until {d.senior.preferredName.split(" ")[0]} agrees on the phone.</p>}
              {d.senior.callsPausedUntil && new Date(d.senior.callsPausedUntil) > new Date() ? <StatusPill tone="watch" className="mt-3">Paused until {fmtDate(d.senior.callsPausedUntil)}</StatusPill> : null}
            </Card>
            <Card className="p-5">
              <p className="type-h3 text-ink">Tasks</p>
              <ul className="mt-2 space-y-2">
                {d.tasks.map((t) => (
                  <li key={t.id} className="flex items-start gap-2">
                    <input id={`task-${t.id}`} type="checkbox" checked={Boolean(t.doneAt)} onChange={(e) => task.mutate({ taskId: t.id, done: e.target.checked })} className="mt-1 size-4 accent-[var(--primary)]" />
                    <label htmlFor={`task-${t.id}`} className={`text-[14px] ${t.doneAt ? "text-ink-2 line-through" : "text-ink"}`}>{t.title}<span className="block text-[12px] text-ink-2">Due {fmtDate(t.dueAt)}</span></label>
                  </li>
                ))}
                {!d.tasks.length ? <p className="type-sm text-ink-2">No tasks open.</p> : null}
              </ul>
            </Card>
            <Card className="p-5">
              <p className="type-h3 text-ink">Health notes</p>
              <p className="type-sm mt-1 text-ink-2">{d.senior.healthNotes || "No notes recorded."}</p>
              <p className="type-sm mt-3 text-ink-2">Emergency contacts</p>
              <ul className="mt-1 space-y-1">{(d.senior.emergencyContacts ?? []).map((c) => <li key={c.phone} className="text-[14px] text-ink">{c.name} · {c.relation} · {c.phone}</li>)}</ul>
            </Card>
          </div>

          <div>
            <h2 className="type-h2 mb-3 text-ink">Open alerts</h2>
            <div className="grid gap-3 xl:grid-cols-2">
              {d.alerts.filter((a) => a.status !== "resolved").map((a) => (
                <AlertCard key={a.id} alert={a} steps={a.steps} onAcknowledge={() => ack.mutate({ alertId: a.id })} busy={ack.isPending} />
              ))}
              {!d.alerts.filter((a) => a.status !== "resolved").length ? <p className="type-sm text-ink-2">No open alerts.</p> : null}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <p className="type-h3 text-ink">Recent calls</p>
              <ul className="mt-3 space-y-2">
                {d.calls.slice(0, 8).map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-surface-2 px-3 py-2">
                    <div>
                      <p className="text-[14px] font-semibold text-ink">{fmtDate(c.scheduledAt)} · {fmtTime(c.scheduledAt)}</p>
                      <p className="text-[12px] capitalize text-ink-2">{c.status.replace("_", " ")} · {c.language} · {c.engine}</p>
                    </div>
                    {c.transcript?.length ? <Button size="sm" variant="quiet" onClick={() => setTranscript(c.transcript as typeof transcript)}>Transcript</Button> : null}
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-5">
              <p className="type-h3 text-ink">Coordinator notes</p>
              <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                {d.notes.map((n) => <div key={n.id} className="rounded-[8px] bg-surface-2 p-3"><p className="type-sm text-ink">{n.body}</p><p className="text-[12px] text-ink-2">{n.author} · {fmtDate(n.createdAt)}</p></div>)}
                {!d.notes.length ? <p className="type-sm text-ink-2">No notes yet.</p> : null}
              </div>
              <Textarea rows={2} className="mt-3" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Spoke to the neighbour; she will check at 4 pm." aria-label="New coordinator note" />
              {error ? <p role="alert" className="mt-2 rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{error}</p> : null}
              <Button size="sm" className="mt-2" loading={addNote.isPending} onClick={() => { setError(null); addNote.mutate({ seniorId: d.senior.id, body: note }); }}>Add note</Button>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <p className="type-h3 text-ink">Medicines</p>
              <ul className="mt-2 space-y-1">{d.medicines.map((m) => <li key={m.id} className="type-sm flex justify-between text-ink"><span>{m.name} {m.strength}</span><span className="text-ink-2">{m.times?.join(", ")} · stock {m.stockCount}</span></li>)}</ul>
              <p className="type-sm mt-3 text-ink-2">{d.doses.filter((x) => x.status === "missed").length} missed doses in the last seven days.</p>
            </Card>
            <Card className="p-5">
              <p className="type-h3 text-ink">Bookings</p>
              <ul className="mt-2 space-y-2">{d.bookings.map((b) => <li key={b.booking.id}><BookingCard booking={{ ...b.booking, vendorName: b.vendorName }} /></li>)}</ul>
              {!d.bookings.length ? <p className="type-sm text-ink-2">No visits booked.</p> : null}
            </Card>
          </div>
        </div>
      ) : null}
      <Modal open={Boolean(transcript)} onClose={() => setTranscript(null)} title="Call transcript" width="lg">
        {transcript ? <CallPlayer transcript={transcript} title="Saved transcript" /> : null}
      </Modal>
    </ConsoleShell>
  );
}

export function Calls() {
  const q = trpc.console.calls.useQuery();
  const [status, setStatus] = useState("all");
  const rows = (q.data ?? []).filter((r) => status === "all" || r.call.status === status);
  return (
    <ConsoleShell>
      <PageHeader eyebrow="Calls" title="Call log" subtitle="Every attempt, its outcome and its language. Transcripts are shown only when the parent has consented." />
      <div className="mb-4 flex flex-wrap gap-2">
        {["all", "answered", "missed", "declined", "paused", "ringing"].map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold capitalize ${status === s ? "bg-primary text-on-primary" : "bg-surface-2 text-ink-2"}`}>{s}</button>
        ))}
      </div>
      {q.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-left">
          <thead className="border-b border-line bg-surface-2"><tr>{["When", "Parent", "Family", "Status", "Language", "Engine", ""].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-semibold text-ink-2">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(({ call, seniorName, familyName }) => (
              <tr key={call.id} className="border-b border-line/60">
                <td className="px-4 py-3 text-[14px] text-ink">{fmtDate(call.scheduledAt)} · {fmtTime(call.scheduledAt)}</td>
                <td className="px-4 py-3 text-[14px] font-semibold text-ink">{seniorName}</td>
                <td className="px-4 py-3 text-[14px] text-ink-2">{familyName}</td>
                <td className="px-4 py-3"><StatusPill tone={call.status === "answered" ? "good" : call.status === "missed" ? "high" : call.status === "declined" ? "watch" : "neutral"}>{call.status.replace("_", " ")}</StatusPill></td>
                <td className="px-4 py-3 text-[14px] text-ink-2">{call.language === "kn" ? "Kannada" : call.language === "hi" ? "Hindi" : "English"}</td>
                <td className="px-4 py-3 text-[14px] capitalize text-ink-2">{call.engine}</td>
                <td className="px-4 py-3 text-right"><Link href={`/console/seniors/${call.seniorId}`} className="type-sm font-semibold text-primary hover:underline">Open parent</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && !q.isLoading ? <div className="p-6"><EmptyState icon={<Stethoscope className="size-6" aria-hidden />} title="No calls in this filter" body="Try another status, or wait for the next scheduled window." /></div> : null}
      </Card>
      <p className="type-sm mt-3 text-ink-2">Calls are simulated in this demo. Real telephony requires the owner’s provider credentials and is never faked.</p>
      <div className="mt-4 flex items-center gap-2 text-ink-2"><BellRing className="size-4" aria-hidden /><span className="type-sm">Missed calls raise an alert after the retry window.</span></div>
    </ConsoleShell>
  );
}

export { AlertTriangle, CalendarClock };
