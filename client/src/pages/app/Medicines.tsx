/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useState } from "react";
import { Check, Clock, Plus, Trash2, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AppShell } from "@/components/shells";
import { Button, Card, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton, StatusPill, Switch } from "@/components/kj";
import { DoseGrid } from "@/components/care";
import { useFamily } from "@/hooks/useFamily";

const emptyForm = { name: "", strength: "", instructions: "", times: "08:00", startDate: new Date().toISOString().slice(0, 10), prescriber: "", critical: false, stockCount: 30, refillThreshold: 7 };

export default function Medicines() {
  const { senior, membership } = useFamily();
  const isAdmin = membership?.role === "admin";
  const q = trpc.family.medicines.useQuery({ seniorId: senior?.id ?? 0 }, { enabled: Boolean(senior) });
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const add = trpc.family.addMedicine.useMutation({
    onSuccess: () => { setOpen(false); setForm(emptyForm); utils.family.medicines.invalidate(); utils.family.today.invalidate(); },
    onError: (e) => setError(e.message),
  });
  const log = trpc.family.logDose.useMutation({
    onSuccess: () => { utils.family.medicines.invalidate(); utils.family.today.invalidate(); },
  });
  const del = trpc.family.deleteMedicine.useMutation({ onSuccess: () => utils.family.medicines.invalidate() });

  return (
    <AppShell title="Medicines">
      <PageHeader
        eyebrow="Medicines"
        title="Reminders, not prescriptions"
        subtitle="We remind and record. We never advise a change in dose. Please keep this list exactly as the prescription says."
        actions={isAdmin ? <Button onClick={() => setOpen(true)} icon={<Plus className="size-4" aria-hidden />}>Add medicine</Button> : null}
      />
      {!isAdmin ? <p className="type-sm mb-4 rounded-[8px] bg-surface-2 p-3 text-ink-2">You can see medicines and log a dose. Only a family admin can add or remove a medicine.</p> : null}
      {q.isLoading ? <Skeleton className="h-96 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {q.data && !q.data.scopes.medicines ? (
        <EmptyState title="Medicines are private" body={`${senior?.preferredName.split(" ")[0]} has chosen not to share medicine details with the family.`} />
      ) : (
        <div className="space-y-4">
          {q.data?.medicines.length ? (
            <Card className="p-4">
              <p className="type-h3 text-ink">Last seven days</p>
              <p className="type-sm mb-3 text-ink-2">Each square is one scheduled dose. Filled means taken, a dash means missed.</p>
              <DoseGrid
                medicines={q.data.medicines.map((m) => ({ id: m.id, name: m.name, strength: m.strength, times: m.times ?? [] }))}
                doses={q.data.doses.map((d) => ({ medicineId: d.medicineId, status: d.status, scheduledAt: d.scheduledAt }))}
              />
            </Card>
          ) : null}

          {q.data?.medicines.map((m) => (
            <Card key={m.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="type-h3 text-ink">{m.name} {m.strength}</p>
                    {m.critical ? <StatusPill tone="watch">Critical medicine</StatusPill> : null}
                    {m.stockCount <= m.refillThreshold ? <StatusPill tone="high">Refill soon</StatusPill> : <StatusPill tone="good">Stock {m.stockCount}</StatusPill>}
                  </div>
                  <p className="type-sm mt-1 flex items-center gap-1 text-ink-2"><Clock className="size-4" aria-hidden /> {m.times?.join(" · ")} · from {new Date(`${m.startDate}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}{m.prescriber ? ` · ${m.prescriber}` : ""}</p>
                  {m.instructions ? <p className="type-sm mt-1 text-ink-2">{m.instructions}</p> : null}
                </div>
                {isAdmin ? (
                  <Button variant="quiet" size="sm" aria-label={`Remove ${m.name}`} onClick={() => { if (window.confirm(`Remove ${m.name} from the reminder list?`)) del.mutate({ id: m.id }); }} icon={<Trash2 className="size-4" aria-hidden />}>Remove</Button>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="type-sm text-ink-2">Log a dose now:</span>
                <Button size="sm" variant="secondary" onClick={() => log.mutate({ medicineId: m.id, status: "taken" })} icon={<Check className="size-4" aria-hidden />}>Taken</Button>
                <Button size="sm" variant="secondary" onClick={() => log.mutate({ medicineId: m.id, status: "missed" })} icon={<X className="size-4" aria-hidden />}>Missed</Button>
                <Button size="sm" variant="secondary" onClick={() => log.mutate({ medicineId: m.id, status: "unsure" })}>Not sure</Button>
              </div>
            </Card>
          ))}
          {!q.data?.medicines.length ? <EmptyState title="No medicines yet" body="Add the tablets exactly as the strip says, with the times your parent takes them." action={isAdmin ? <Button onClick={() => setOpen(true)} icon={<Plus className="size-4" aria-hidden />}>Add the first medicine</Button> : undefined} /> : null}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add a medicine"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button loading={add.isPending} onClick={() => { setError(null); add.mutate({ seniorId: senior!.id, name: form.name, strength: form.strength, instructions: form.instructions, times: form.times.split(",").map((t) => t.trim()).filter(Boolean), startDate: form.startDate, prescriber: form.prescriber, critical: form.critical, stockCount: Number(form.stockCount), refillThreshold: Number(form.refillThreshold) }); }}>Save medicine</Button></div>}
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name on the strip" htmlFor="m-name"><Input id="m-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Telmisartan" /></Field>
            <Field label="Strength" htmlFor="m-strength"><Input id="m-strength" value={form.strength} onChange={(e) => setForm({ ...form, strength: e.target.value })} placeholder="40 mg" /></Field>
          </div>
          <Field label="Times" htmlFor="m-times" hint="24-hour times, separated by commas: 08:00, 20:00"><Input id="m-times" value={form.times} onChange={(e) => setForm({ ...form, times: e.target.value })} /></Field>
          <Field label="Instructions" htmlFor="m-inst"><Input id="m-inst" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} placeholder="After breakfast, with water" /></Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Start date" htmlFor="m-start"><Input id="m-start" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
            <Field label="Stock" htmlFor="m-stock"><Input id="m-stock" type="number" min={0} value={form.stockCount} onChange={(e) => setForm({ ...form, stockCount: Number(e.target.value) })} /></Field>
            <Field label="Refill at" htmlFor="m-refill"><Input id="m-refill" type="number" min={0} value={form.refillThreshold} onChange={(e) => setForm({ ...form, refillThreshold: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Prescribed by" htmlFor="m-prescriber"><Input id="m-prescriber" value={form.prescriber} onChange={(e) => setForm({ ...form, prescriber: e.target.value })} placeholder="Dr. R. Hegde" /></Field>
          <Switch checked={form.critical} onChange={(v) => setForm({ ...form, critical: v })} label="Critical medicine — flag two missed doses in two days" />
          {error ? <p role="alert" className="rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{error}</p> : null}
        </div>
      </Modal>
    </AppShell>
  );
}

export { Select };
