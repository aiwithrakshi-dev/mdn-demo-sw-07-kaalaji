/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useState } from "react";
import { Link } from "wouter";
import { Activity as ActivityIcon, BookOpen, Check, FileText, ShieldCheck, Store } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { ConsoleShell, useSession } from "@/components/shells";
import { Button, Card, Credit, EmptyState, ErrorState, Field, Input, LinkButton, Modal, PageHeader, Select, Skeleton, StatusPill, Switch, Tabs, WHATSAPP_LINK } from "@/components/kj";
import { BookingCard, VendorCard } from "@/components/care";
import { fmtDate, fmtTime } from "@/hooks/useFamily";
import { CREDIT } from "@shared/credits";
import { SCRIPT, RED_FLAG_PHRASES } from "@shared/scripts";

export function Vendors() {
  const q = trpc.console.vendors.useQuery();
  const { user } = useSession();
  const utils = trpc.useUtils();
  const [docs, setDocs] = useState<Record<number, string>>({});
  const verify = trpc.console.verifyVendor.useMutation({ onSuccess: () => utils.console.vendors.invalidate() });
  const isLead = user?.platformRole === "coordinator_lead";
  return (
    <ConsoleShell>
      <PageHeader eyebrow="Network" title="Vendors" subtitle="Nurses, labs, physiotherapists, drivers and grocery help. Only verified vendors can be booked. Verification is a document check, not a clinical endorsement." />
      {!isLead ? <p className="type-sm mb-4 rounded-[8px] bg-surface-2 p-3 text-ink-2">You can see the network and book vendors. Only a coordinator lead can verify or unverify a vendor.</p> : null}
      {q.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {q.data?.map((v) => (
          <VendorCard
            key={v.id}
            vendor={v}
            action={
              isLead ? (
                <div className="w-full">
                  <Input value={docs[v.id] ?? v.verificationDocs} onChange={(e) => setDocs({ ...docs, [v.id]: e.target.value })} placeholder="Verification note: ID, certificate, reference" aria-label={`Verification note for ${v.name}`} className="h-10 text-[14px]" />
                  <div className="mt-2 flex gap-2">
                    {v.verified ? <Button size="sm" variant="secondary" onClick={() => verify.mutate({ vendorId: v.id, verified: false, docs: docs[v.id] ?? v.verificationDocs })}>Remove verification</Button> : <Button size="sm" onClick={() => verify.mutate({ vendorId: v.id, verified: true, docs: docs[v.id] ?? v.verificationDocs })} icon={<Check className="size-4" aria-hidden />}>Verify vendor</Button>}
                  </div>
                </div>
              ) : null
            }
          />
        ))}
      </div>
    </ConsoleShell>
  );
}

export function Bookings() {
  const q = trpc.console.bookings.useQuery();
  const queues = trpc.console.queues.useQuery();
  const vendors = trpc.console.vendors.useQuery();
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const [needId, setNeedId] = useState<number | null>(null);
  const [vendorId, setVendorId] = useState<number | null>(null);
  const [slot, setSlot] = useState("");
  const [price, setPrice] = useState(600);
  const [err, setErr] = useState<string | null>(null);
  const create = trpc.console.createBooking.useMutation({
    onSuccess: () => { setOpen(false); utils.console.bookings.invalidate(); utils.console.queues.invalidate(); },
    onError: (e) => setErr(e.message),
  });
  const update = trpc.console.updateBooking.useMutation({ onSuccess: () => { utils.console.bookings.invalidate(); utils.console.queues.invalidate(); } });

  const verified = (vendors.data ?? []).filter((v) => v.verified);
  const needs = queues.data?.needs ?? [];

  return (
    <ConsoleShell>
      <PageHeader eyebrow="Visits" title="Bookings" subtitle="Arrange a verified vendor for an open need. The price is shown to the family before the booking is confirmed; no payment is collected here." actions={<Button onClick={() => { setOpen(true); setErr(null); setNeedId(needs[0]?.need.id ?? null); setVendorId(verified[0]?.id ?? null); }} icon={<Store className="size-4" aria-hidden />} disabled={!needs.length || !verified.length}>New booking</Button>} />
      {q.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        {q.data?.map(({ booking, vendorName, seniorName, familyName }) => (
          <BookingCard
            key={booking.id}
            booking={{ ...booking, vendorName, seniorName }}
            action={
              <div className="flex flex-wrap gap-2">
                <span className="type-sm self-center text-ink-2">{familyName} · ₹{booking.priceShown}</span>
                {booking.status === "requested" ? <Button size="sm" variant="secondary" onClick={() => update.mutate({ bookingId: booking.id, status: "accepted" })}>Mark accepted</Button> : null}
                {booking.status === "accepted" ? <Button size="sm" onClick={() => update.mutate({ bookingId: booking.id, status: "completed", note: "Visit completed; coordinator confirmed by phone." })}>Mark completed</Button> : null}
                {["requested", "accepted"].includes(booking.status) ? <Button size="sm" variant="quiet" onClick={() => update.mutate({ bookingId: booking.id, status: "cancelled" })}>Cancel</Button> : null}
              </div>
            }
          />
        ))}
        {q.data && !q.data.length ? <EmptyState icon={<Store className="size-6" aria-hidden />} title="No bookings yet" body="Bookings created from an open need will appear here with their vendor, time and price." /> : null}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New booking" footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button loading={create.isPending} onClick={() => { setErr(null); if (needId && vendorId && slot) create.mutate({ needId, vendorId, slotStart: new Date(slot).toISOString(), durationMinutes: 60, priceShown: Number(price) }); else setErr("Choose a need, a vendor and a time."); }}>Send to vendor</Button></div>}>
        <div className="space-y-4">
          <Field label="Open need" htmlFor="b-need">
            <Select id="b-need" value={needId ?? ""} onChange={(e) => setNeedId(Number(e.target.value))}>
              {needs.map((n) => <option key={n.need.id} value={n.need.id}>{n.seniorName} · {n.need.kind} · {n.need.details?.slice(0, 60)}</option>)}
            </Select>
          </Field>
          <Field label="Verified vendor" htmlFor="b-vendor">
            <Select id="b-vendor" value={vendorId ?? ""} onChange={(e) => setVendorId(Number(e.target.value))}>
              {verified.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.kind} · {v.areas?.join(", ")}</option>)}
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Visit starts" htmlFor="b-slot"><Input id="b-slot" type="datetime-local" value={slot} onChange={(e) => setSlot(e.target.value)} /></Field>
            <Field label="Price shown to family (₹)" htmlFor="b-price"><Input id="b-price" type="number" min={0} value={price} onChange={(e) => setPrice(Number(e.target.value))} /></Field>
          </div>
          {err ? <p role="alert" className="rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{err}</p> : null}
          <p className="type-sm text-ink-2">The vendor receives this request in their portal and accepts or declines. The family sees the price and the status. No commission is added in this demo.</p>
        </div>
      </Modal>
    </ConsoleShell>
  );
}

export function ConsoleReports() {
  const q = trpc.console.reports.useQuery();
  return (
    <ConsoleShell>
      <PageHeader eyebrow="Reports" title="Weekly reports" subtitle="Every family receives one page a week. Open a family to regenerate or read it in full." />
      {q.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-left">
          <thead className="border-b border-line bg-surface-2"><tr>{["Week", "Parent", "Family", "Calls", "Summary", ""].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-semibold text-ink-2">{h}</th>)}</tr></thead>
          <tbody>
            {q.data?.map(({ report, seniorName, familyName }) => {
              const c = report.content as { checkinsAnswered?: number; summary?: string };
              return (
                <tr key={report.id} className="border-b border-line/60">
                  <td className="px-4 py-3 text-[14px] text-ink">{fmtDate(`${report.weekStart}T00:00:00+05:30`)}</td>
                  <td className="px-4 py-3 text-[14px] font-semibold text-ink">{seniorName}</td>
                  <td className="px-4 py-3 text-[14px] text-ink-2">{familyName}</td>
                  <td className="px-4 py-3 text-[14px] text-ink-2">{c.checkinsAnswered ?? 0}/7</td>
                  <td className="max-w-[320px] px-4 py-3 text-[13px] text-ink-2">{c.summary}</td>
                  <td className="px-4 py-3 text-right"><Link href={`/console/seniors/${report.seniorId}`} className="type-sm font-semibold text-primary hover:underline">Open parent</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {q.data && !q.data.length ? <div className="p-6"><EmptyState icon={<FileText className="size-6" aria-hidden />} title="No reports yet" body="Reports are generated on Sunday evening, or from a parent’s file." /></div> : null}
      </Card>
    </ConsoleShell>
  );
}

export function ActivityPage() {
  const q = trpc.console.activity.useQuery();
  return (
    <ConsoleShell>
      <PageHeader eyebrow="Audit" title="Activity" subtitle="Who did what, and when. Sensitive actions are recorded so a family can ask, and a coordinator can answer." />
      {q.isLoading ? <Skeleton className="h-64 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <Card className="p-0">
        <ul className="divide-y divide-line">
          {q.data?.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 items-center justify-center rounded-full bg-surface-2 text-ink-2"><ActivityIcon className="size-4" aria-hidden /></span>
                <div>
                  <p className="text-[15px] font-semibold text-ink">{a.action}</p>
                  <p className="type-sm text-ink-2">{a.entity}{a.entityId ? ` #${a.entityId}` : ""}{a.familyId ? ` · family ${a.familyId}` : ""}{a.meta ? ` · ${a.meta}` : ""}</p>
                </div>
              </div>
              <p className="type-sm text-ink-2">{new Date(a.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST</p>
            </li>
          ))}
        </ul>
        {q.data && !q.data.length ? <div className="p-6"><EmptyState icon={<ShieldCheck className="size-6" aria-hidden />} title="No activity yet" body="Actions in the console and family app will be listed here." /></div> : null}
      </Card>
    </ConsoleShell>
  );
}

export function DesignSystem() {
  const [sw, setSw] = useState(false);
  const colors = [
    ["Bg", "var(--bg)"], ["Surface", "var(--surface)"], ["Surface 2", "var(--surface-2)"], ["Line", "var(--line)"], ["Ink", "var(--ink)"], ["Ink 2", "var(--ink-2)"], ["Primary", "var(--primary)"], ["Primary soft", "var(--primary-soft)"], ["Urgent", "var(--urgent)"], ["High", "var(--high)"], ["Watch", "var(--watch)"], ["Info", "var(--info)"],
  ];
  return (
    <ConsoleShell>
      <PageHeader eyebrow="Foundations" title="Design system" subtitle="Evening verandah: warm paper, deep ink, one green thread. Built for a 640 px phone in a Dubai meeting and a coordinator’s wide screen." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <p className="type-h3 text-ink">Colour</p>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {colors.map(([name, v]) => (
              <div key={name} className="overflow-hidden rounded-[8px] border border-line">
                <div className="h-14" style={{ background: v }} />
                <p className="px-2 py-1 text-[12px] font-semibold text-ink">{name}</p>
              </div>
            ))}
          </div>
          <p className="type-sm mt-3 text-ink-2">Dark mode swaps paper for night verandah; the green lightens to stay legible. Contrast targets 4.5:1 for body text.</p>
        </Card>
        <Card className="p-5">
          <p className="type-h3 text-ink">Type</p>
          <p className="type-display mt-2 text-ink">Aa ಕನ್ನಡ</p>
          <p className="type-h1 text-ink">Heading one</p>
          <p className="type-h2 text-ink">Heading two</p>
          <p className="type-body text-ink-2">Body text is 17/28 Figtree, with Noto Sans Kannada and Devanagari for the call languages. Digits are tabular in figures.</p>
          <p className="type-label mt-2 text-ink-2">LABEL · 13/18 SEMIBOLD</p>
        </Card>
        <Card className="p-5">
          <p className="type-h3 text-ink">Controls</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="quiet">Quiet</Button>
            <Button variant="destructive">Destructive</Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["good", "watch", "high", "urgent", "info", "neutral"] as const).map((t) => <StatusPill key={t} tone={t}>{t}</StatusPill>)}
          </div>
          <div className="mt-3"><Switch checked={sw} onChange={setSw} label="A switch, 44 px tall" /></div>
          <div className="mt-3"><Input placeholder="An input" aria-label="Example input" /></div>
        </Card>
        <Card className="p-5">
          <p className="type-h3 text-ink">Rules</p>
          <ul className="mt-2 space-y-1">
            {["44 px minimum touch target; 12 px minimum label", "Status is never colour alone: label and icon too", "Motion is optional; reduced motion is respected", "One primary action per screen", "No stock photography of sad elders; illustrated windows instead"].map((t) => <li key={t} className="type-sm text-ink-2">• {t}</li>)}
          </ul>
          <p className="type-h3 mt-4 text-ink">Watermark and credit</p>
          <div className="mt-2 rounded-[8px] bg-primary p-4 text-on-primary"><p className="text-[18px] font-bold">Kaalaji</p><p className="text-[13px] opacity-80">Design &amp; developed by mydesignnexus</p><p className="text-[12px] opacity-80">{CREDIT.url}</p></div>
          <Credit className="mt-2" />
        </Card>
      </div>
      <div className="mt-5"><LinkButton href="/console/about" variant="secondary" icon={<BookOpen className="size-4" aria-hidden />}>About the team and decisions</LinkButton></div>
    </ConsoleShell>
  );
}

export function ConsoleSettings() {
  const [notify, setNotify] = useState(() => localStorage.getItem("kj-notify") !== "off");
  const [digest, setDigest] = useState(() => localStorage.getItem("kj-digest") === "on");
  return (
    <ConsoleShell>
      <PageHeader eyebrow="Preferences" title="Your console" subtitle="These settings live in this browser only; they do not change what the family sees." />
      <div className="max-w-2xl space-y-4">
        <Card className="p-5">
          <p className="type-h3 text-ink">Notifications</p>
          <div className="mt-3 space-y-3">
            <Switch checked={notify} onChange={(v) => { setNotify(v); localStorage.setItem("kj-notify", v ? "on" : "off"); }} label="Play a chime when an urgent alert opens" />
            <Switch checked={digest} onChange={(v) => { setDigest(v); localStorage.setItem("kj-digest", v ? "on" : "off"); }} label="Show a morning digest of missed check-ins on the queue page" />
          </div>
        </Card>
        <Card className="p-5">
          <p className="type-h3 text-ink">Working hours</p>
          <p className="type-body mt-1 text-ink-2">Coordinators cover 8 am – 8 pm IST, Monday to Saturday. The escalation chain runs outside these hours to the on-call lead and the family’s emergency contact. This demo does not dial real phones.</p>
        </Card>
        <Card className="p-5">
          <p className="type-h3 text-ink">Help</p>
          <p className="type-sm mt-1 text-ink-2">Questions about the console or a family: WhatsApp <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">+91 8861 241984</a>.</p>
          <Credit className="mt-3" />
        </Card>
      </div>
    </ConsoleShell>
  );
}

export function ConsoleAbout() {
  const [tab, setTab] = useState<"principles" | "audit" | "scripts">("principles");
  return (
    <ConsoleShell>
      <PageHeader eyebrow="About" title="How this was built" subtitle="Kaalaji is a Manus demonstration project, designed and developed by mydesignnexus. The families are fictional; the behaviour is real." />
      <Tabs label="About sections" value={tab} onChange={setTab} tabs={[{ id: "principles", label: "Principles" }, { id: "audit", label: "Feature audit" }, { id: "scripts", label: "Call scripts" }]} />
      {tab === "principles" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <p className="type-h3 text-ink">What we chose, and why</p>
            <ul className="mt-2 space-y-2">
              {[
                ["A phone call, not an app for parents", "An 82-year-old should not learn a new interface to be cared for."],
                ["Consent before convenience", "No call, no check-in, no recording without the parent’s yes."],
                ["Honest limits", "No medical advice, no ambulance promise, no invented integrations."],
                ["One owner per alert", "An alert without a person is just a notification."],
                ["Simulation over pretence", "The phone engine is simulated, and says so on every screen."],
              ].map(([t, d]) => <li key={t} className="type-sm text-ink"><span className="font-semibold">{t}.</span> <span className="text-ink-2">{d}</span></li>)}
            </ul>
          </Card>
          <Card className="p-5">
            <p className="type-h3 text-ink">Credits</p>
            <p className="type-body mt-2 text-ink-2">Design and development by mydesignnexus. Product film narration recorded with Manus voice. Illustrations drawn in SVG, no stock photography.</p>
            <p className="type-sm mt-2 text-ink-2">Contact: WhatsApp +91 8861 241984 · {CREDIT.url}</p>
            <div className="mt-3 flex flex-wrap gap-2"><LinkButton href="/console/design-system" variant="secondary">Design system</LinkButton><LinkButton href={WHATSAPP_LINK} external>WhatsApp</LinkButton></div>
            <Credit className="mt-3" />
          </Card>
        </div>
      ) : null}
      {tab === "audit" ? (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-line bg-surface-2"><tr>{["Feature", "Where", "State"].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-semibold text-ink-2">{h}</th>)}</tr></thead>
            <tbody>
              {[
                ["Daily check-in calls", "Phone simulator, call log, check-ins", "Working (simulated)"],
                ["Consent capture and scopes", "Simulator consent step, family privacy", "Working"],
                ["Red flags and urgent alerts", "Script engine, alert chain", "Working"],
                ["Medicine reminders and dose log", "Family medicines, call engine", "Working"],
                ["Vendor bookings", "Needs, console bookings, vendor portal", "Working"],
                ["Weekly reports", "Family and console reports", "Working"],
                ["Family invitations", "Family and privacy, /invite/:token", "Working"],
                ["Password reset", "Forgot password, /reset-password/:token", "Working (demo link)"],
                ["Real telephone calls", "Integrations", "Not configured, clearly simulated"],
                ["Payments", "Plans", "Not implemented by design"],
              ].map(([f, w, s]) => <tr key={f} className="border-b border-line/60"><td className="px-4 py-3 text-[14px] font-semibold text-ink">{f}</td><td className="px-4 py-3 text-[14px] text-ink-2">{w}</td><td className="px-4 py-3"><StatusPill tone={s === "Working" ? "good" : s === "Working (simulated)" ? "info" : "watch"}>{s}</StatusPill></td></tr>)}
            </tbody>
          </table>
        </Card>
      ) : null}
      {tab === "scripts" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <p className="type-h3 text-ink">Approved script · v3</p>
            <ol className="mt-2 space-y-2">
              {SCRIPT.map((s, i) => <li key={s.id} className="type-sm text-ink"><span className="font-semibold">{i + 1}. {s.id}</span><span className="block text-ink-2">{s.say.en.replace("{name}", "…").replace("{medicine}", "…")}</span></li>)}
            </ol>
          </Card>
          <Card className="p-5">
            <p className="type-h3 text-ink">Red-flag phrases</p>
            <div className="mt-2 space-y-2">
              {Object.entries(RED_FLAG_PHRASES).map(([lang, phrases]) => <div key={lang}><p className="type-label text-ink-2">{lang === "kn" ? "Kannada" : lang === "hi" ? "Hindi" : "English"}</p><p className="type-sm text-ink">{phrases.join(" · ")}</p></div>)}
            </div>
          </Card>
        </div>
      ) : null}
    </ConsoleShell>
  );
}

export { fmtTime };
