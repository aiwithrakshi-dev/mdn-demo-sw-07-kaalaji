/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useState } from "react";
import { Link } from "wouter";
import { Database, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { ConsoleShell } from "@/components/shells";
import { Button, Card, Credit, ErrorState, Field, Input, LinkButton, PageHeader, Select, Skeleton, StatusPill } from "@/components/kj";
import { CREDIT } from "@shared/credits";
import { SCRIPT, RED_FLAG_PHRASES } from "@shared/scripts";

export function AdminOverview() {
  const q = trpc.admin.overview.useQuery();
  return (
    <ConsoleShell kind="admin">
      <PageHeader eyebrow="Platform admin" title="Kaalaji at a glance" subtitle="Operational counts for the demonstration workspace. No family content is shown here." />
      {q.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {q.data ? [
          ["Families", q.data.families], ["Parents", q.data.seniors], ["Users", q.data.users], ["Vendors", q.data.vendors],
          ["Calls", q.data.calls], ["Check-ins", q.data.checkins], ["Dose events", q.data.doses], ["Bookings", q.data.bookings],
        ].map(([k, v]) => (
          <Card key={String(k)} className="p-4"><p className="text-[13px] font-semibold text-ink-2">{k}</p><p className="type-figure mt-1 text-ink">{v}</p></Card>
        )) : null}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <p className="type-h3 text-ink">Quick links</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton href="/admin/plans" variant="secondary">Plans</LinkButton>
            <LinkButton href="/admin/scripts" variant="secondary">Call scripts</LinkButton>
            <LinkButton href="/admin/coordinators" variant="secondary">Coordinators</LinkButton>
            <LinkButton href="/admin/watermark" variant="secondary">Watermark</LinkButton>
            <LinkButton href="/admin/system" variant="secondary">System</LinkButton>
          </div>
        </Card>
        <Card className="p-5">
          <p className="type-h3 text-ink">Demo accounts</p>
          <p className="type-sm mt-1 text-ink-2">Family, coordinator, vendor and admin accounts all use the password Demo@12345. Seeded data can be reset from System or from the family Settings page.</p>
          <LinkButton href="/login" className="mt-3" variant="secondary">Open the sign-in page</LinkButton>
        </Card>
      </div>
    </ConsoleShell>
  );
}

export function AdminPlans() {
  const q = trpc.admin.plans.useQuery();
  return (
    <ConsoleShell kind="admin">
      <PageHeader eyebrow="Commercial" title="Plans" subtitle="Indicative plans for the demonstration. There is no billing engine, no card form and no payment in this build." />
      <div className="grid gap-4 md:grid-cols-3">
        {q.data?.map((p) => (
          <Card key={p.name} className="p-5">
            <p className="type-h3 text-ink">{p.name}</p>
            <p className="type-h1 mt-1 text-ink">{p.price}</p>
            <ul className="mt-3 space-y-1">{p.features.map((f) => <li key={f} className="type-sm text-ink-2">• {f}</li>)}</ul>
            <StatusPill tone="neutral" className="mt-3">{p.note}</StatusPill>
          </Card>
        ))}
      </div>
    </ConsoleShell>
  );
}

export function AdminScripts() {
  const scripts = trpc.admin.scripts.useQuery();
  const flags = trpc.admin.redFlags.useQuery();
  const utils = trpc.useUtils();
  const [lang, setLang] = useState<"kn" | "hi" | "en">("kn");
  const [phrase, setPhrase] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const add = trpc.admin.addRedFlag.useMutation({ onSuccess: () => { setPhrase(""); utils.admin.redFlags.invalidate(); }, onError: (e) => setErr(e.message) });
  const remove = trpc.admin.removeRedFlag.useMutation({ onSuccess: () => utils.admin.redFlags.invalidate() });
  return (
    <ConsoleShell kind="admin">
      <PageHeader eyebrow="Clinical safety" title="Call scripts and red flags" subtitle="Only approved lines are ever spoken. Red-flag phrases end the script and raise an urgent alert — they are never answered with advice." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <p className="type-h3 text-ink">Stored script versions</p>
          {scripts.isLoading ? <Skeleton className="mt-3 h-24 w-full" /> : null}
          <ul className="mt-3 space-y-2">
            {scripts.data?.map((s) => (
              <li key={s.id} className="flex items-center justify-between rounded-[8px] bg-surface-2 px-3 py-2">
                <div><p className="text-[15px] font-semibold text-ink">{s.language === "kn" ? "Kannada" : s.language === "hi" ? "Hindi" : "English"} · v{s.version}</p><p className="text-[12px] text-ink-2">{Array.isArray(s.steps) ? `${s.steps.length} steps` : "steps stored"}</p></div>
                <StatusPill tone="good">{s.status}</StatusPill>
              </li>
            ))}
            {!scripts.data?.length ? <p className="type-sm text-ink-2">No script rows yet. The runtime uses the approved script in shared/scripts.ts (v{3}).</p> : null}
          </ul>
          <p className="type-h3 mt-5 text-ink">Runtime script</p>
          <ol className="mt-2 space-y-1">{SCRIPT.map((s) => <li key={s.id} className="type-sm text-ink"><span className="font-semibold capitalize">{s.id}</span> <span className="text-ink-2">— {s.say.en.replace("{name}", "…").replace("{medicine}", "…")}</span></li>)}</ol>
        </Card>
        <Card className="p-5">
          <p className="type-h3 text-ink">Red-flag phrases</p>
          <p className="type-sm mt-1 text-ink-2">These phrases are matched in the parent’s reply, in any scripted language. Add a phrase only after a clinician and a native speaker have agreed on it.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Select value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} aria-label="Language" className="h-10 w-32"><option value="kn">Kannada</option><option value="hi">Hindi</option><option value="en">English</option></Select>
            <Input value={phrase} onChange={(e) => setPhrase(e.target.value)} placeholder="New phrase" aria-label="New red-flag phrase" className="h-10 flex-1" />
            <Button size="sm" className="h-10" loading={add.isPending} onClick={() => { setErr(null); add.mutate({ language: lang, phrase }); }} icon={<Plus className="size-4" aria-hidden />}>Add</Button>
          </div>
          {err ? <p role="alert" className="mt-2 rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{err}</p> : null}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {Object.entries(RED_FLAG_PHRASES).map(([l, list]) => list.map((p) => <span key={`${l}-${p}`} className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px] text-ink-2">{l}: {p}</span>))}
          </div>
          <p className="type-label mt-4 text-ink-2">Added in the database</p>
          <ul className="mt-1 space-y-1">
            {flags.data?.map((f) => (
              <li key={f.id} className="flex items-center justify-between rounded-[8px] px-2 py-1 text-[14px] text-ink">
                <span>{f.language} · {f.phrase}</span>
                <button onClick={() => remove.mutate({ id: f.id })} aria-label={`Remove ${f.phrase}`} className="rounded-[8px] p-1 text-ink-2 hover:bg-surface-2 hover:text-urgent"><Trash2 className="size-4" aria-hidden /></button>
              </li>
            ))}
            {!flags.data?.length ? <li className="type-sm text-ink-2">No database additions; the runtime list above is in use.</li> : null}
          </ul>
        </Card>
      </div>
    </ConsoleShell>
  );
}

export function AdminCoordinators() {
  const q = trpc.admin.coordinators.useQuery();
  const utils = trpc.useUtils();
  const assign = trpc.admin.assignCoordinator.useMutation({ onSuccess: () => utils.admin.coordinators.invalidate() });
  return (
    <ConsoleShell kind="admin">
      <PageHeader eyebrow="People" title="Coordinators" subtitle="Each family has a named coordinator. A coordinator sees only the families assigned to them, plus unassigned families if they are a lead." />
      {q.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <div className="grid gap-4 lg:grid-cols-3">
        {q.data?.coordinators.map((c) => (
          <Card key={c.user.id} className="p-5">
            <p className="type-h3 text-ink">{c.user.name}</p>
            <p className="type-sm text-ink-2">{c.user.email} · {c.user.platformRole.replace("_", " ")}</p>
            <p className="type-sm mt-2 text-ink-2">{c.families.length} famil{c.families.length === 1 ? "y" : "ies"} · {c.user.timeZone}</p>
            <ul className="mt-2 space-y-1">{c.families.map((f) => <li key={f.id} className="text-[14px] text-ink">• {f.name}</li>)}</ul>
          </Card>
        ))}
      </div>
      <Card className="mt-5 overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left">
          <thead className="border-b border-line bg-surface-2"><tr>{["Family", "Plan", "Coordinator"].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-semibold text-ink-2">{h}</th>)}</tr></thead>
          <tbody>
            {q.data?.families.map((f) => (
              <tr key={f.id} className="border-b border-line/60">
                <td className="px-4 py-3 text-[15px] font-semibold text-ink">{f.name}</td>
                <td className="px-4 py-3 text-[14px] text-ink-2">{f.plan}</td>
                <td className="px-4 py-3">
                  <Select aria-label={`Coordinator for ${f.name}`} value={f.coordinatorId ?? ""} onChange={(e) => assign.mutate({ familyId: f.id, coordinatorId: e.target.value ? Number(e.target.value) : null })} className="h-10 w-56 text-[14px]">
                    <option value="">Unassigned</option>
                    {q.data.coordinators.map((c) => <option key={c.user.id} value={c.user.id}>{c.user.name}</option>)}
                  </Select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </ConsoleShell>
  );
}

export function AdminWatermark() {
  const q = trpc.admin.watermark.useQuery();
  return (
    <ConsoleShell kind="admin">
      <PageHeader eyebrow="Brand" title="Watermark and credit" subtitle="One constant, used everywhere. The credit cannot be shortened, hidden or removed by a user." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <p className="type-label text-ink-2">Public page footer</p>
          <div className="mt-3 rounded-[8px] border border-line p-4"><Credit /><p className="type-sm mt-1 text-ink-2">WhatsApp Contact +91 8861 241984</p></div>
          <p className="type-label mt-5 text-ink-2">Report watermark</p>
          <div className="mt-3 rounded-[8px] bg-primary p-5 text-on-primary">
            <p className="text-[20px] font-bold">Kaalaji</p>
            <p className="type-sm opacity-85">Design &amp; developed by {CREDIT.name}</p>
            <p className="type-sm opacity-85">{CREDIT.url}</p>
            <p className="mt-2 text-[11px] tracking-widest opacity-70">WATERMARK · {CREDIT.watermark.toUpperCase()} · {CREDIT.watermarkSub.toUpperCase()}</p>
          </div>
          <p className="type-label mt-5 text-ink-2">Phone simulator badge</p>
          <div className="mt-3 rounded-[8px] border border-line bg-surface-2 p-3 text-center"><p className="text-[12px] font-semibold text-ink-2">Kaalaji · mydesignnexus</p></div>
        </Card>
        <Card className="p-5">
          <p className="type-h3 flex items-center gap-2 text-ink"><ShieldCheck className="size-5 text-primary" aria-hidden /> Where it appears</p>
          <ul className="mt-3 space-y-2">
            {["Every public page footer and the contact block", "Family app drawer, About page and Settings", "Weekly reports, including print and PDF", "Coordinator console sidebar and report views", "Vendor portal footer", "Phone simulator status strip", "This admin page and the design system"].map((t) => <li key={t} className="type-sm text-ink-2">• {t}</li>)}
          </ul>
          <p className="type-sm mt-4 text-ink-2">{q.data?.note}</p>
          <p className="type-sm mt-2 text-ink-2">Constant: <code className="rounded bg-surface-2 px-1.5 py-0.5 text-[13px]">{q.data?.credit.line}</code></p>
        </Card>
      </div>
    </ConsoleShell>
  );
}

export function AdminSystem() {
  const q = trpc.admin.system.useQuery();
  const utils = trpc.useUtils();
  const setMode = trpc.admin.setIntegration.useMutation({ onSuccess: () => utils.admin.system.invalidate(), onError: (e) => window.alert(e.message) });
  const reset = trpc.admin.resetDemo.useMutation({ onSuccess: () => window.location.reload() });
  return (
    <ConsoleShell kind="admin">
      <PageHeader eyebrow="Operations" title="System" subtitle="Integrations, background jobs and the latest audit events. Nothing here pretends to be a live service." />
      {q.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <p className="type-h3 text-ink">Integrations</p>
          <p className="type-sm mt-1 text-ink-2">Telephony and messaging are simulated. Switching to live requires the owner’s credentials in the environment; the button will refuse rather than pretend.</p>
          <ul className="mt-3 space-y-2">
            {q.data?.integrations.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-surface-2 px-3 py-2">
                <div><p className="text-[15px] font-semibold text-ink">{i.kind === "telephony" ? "Telephony" : i.kind === "whatsapp" ? "WhatsApp" : i.kind === "sms" ? "SMS" : i.kind}</p><p className="text-[12px] text-ink-2">Updated {new Date(i.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })} · {i.mode === "live" ? "connected" : "simulated in this demo"}</p></div>
                <div className="flex items-center gap-2">
                  <StatusPill tone={i.mode === "live" ? "good" : "watch"}>{i.mode}</StatusPill>
                  <Button size="sm" variant="quiet" onClick={() => setMode.mutate({ id: i.id, mode: i.mode === "live" ? "simulated" : "live" })}>{i.mode === "live" ? "Simulate" : "Go live"}</Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <p className="type-h3 text-ink">Background jobs</p>
          <ul className="mt-3 space-y-2">
            {q.data?.jobs.map((j) => <li key={j.name} className="rounded-[8px] bg-surface-2 px-3 py-2"><p className="text-[14px] font-semibold text-ink">{j.name}</p><p className="text-[12px] text-ink-2">{j.schedule} · last run {j.lastRun}</p></li>)}
          </ul>
          <div className="mt-4 rounded-[8px] border border-urgent/30 bg-urgent-soft p-3">
            <p className="text-[14px] font-semibold text-ink">Reset demonstration data</p>
            <p className="type-sm text-ink-2">Restores the seeded families and removes changes. This cannot be undone.</p>
            <Button size="sm" variant="destructive" className="mt-2" loading={reset.isPending} onClick={() => { if (window.confirm("Reset all demo data?")) reset.mutate(); }} icon={<Database className="size-4" aria-hidden />}>Reset demo</Button>
          </div>
        </Card>
      </div>
      <Card className="mt-4 p-5">
        <p className="type-h3 text-ink">Recent audit events</p>
        <ul className="mt-2 divide-y divide-line">
          {q.data?.recent.map((a) => <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="text-[14px] text-ink">{a.action} · {a.entity}{a.entityId ? ` #${a.entityId}` : ""}</span><span className="type-sm text-ink-2">{new Date(a.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST</span></li>)}
        </ul>
      </Card>
      <p className="type-sm mt-4 text-ink-2">Design &amp; developed by mydesignnexus · <Link href="/console/design-system" className="font-semibold text-primary underline">Design system</Link></p>
    </ConsoleShell>
  );
}
