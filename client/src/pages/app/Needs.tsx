/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useState } from "react";
import { HandHeart, Plus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AppShell } from "@/components/shells";
import { Button, Card, EmptyState, ErrorState, Field, Modal, PageHeader, Select, Skeleton, StatusPill, Textarea } from "@/components/kj";
import { BookingCard, NeedCard } from "@/components/care";
import { useFamily } from "@/hooks/useFamily";

const KINDS = [
  { id: "nurse", label: "A nurse at home" },
  { id: "lab", label: "Lab test at home" },
  { id: "driver", label: "A driver for an appointment" },
  { id: "physio", label: "Physiotherapy" },
  { id: "doctor", label: "Doctor visit" },
  { id: "groceries", label: "Groceries and essentials" },
] as const;

export default function Needs() {
  const { senior } = useFamily();
  const q = trpc.family.needs.useQuery();
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("nurse");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const create = trpc.family.createNeed.useMutation({
    onSuccess: () => { setOpen(false); setDetails(""); utils.family.needs.invalidate(); },
    onError: (e) => setError(e.message),
  });

  return (
    <AppShell title="Needs">
      <PageHeader
        eyebrow="Help at home"
        title="Ask for what is needed"
        subtitle="A coordinator reads every request, suggests a verified vendor, and shows the price before anything is booked. No payment is taken in this demo."
        actions={<Button onClick={() => setOpen(true)} icon={<Plus className="size-4" aria-hidden />}>Ask for help</Button>}
      />
      {q.isLoading ? <div className="space-y-3"><Skeleton className="h-32 w-full" /><Skeleton className="h-32 w-full" /></div> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <div className="space-y-6">
        <section>
          <h2 className="type-h2 mb-3 text-ink">Open requests</h2>
          <div className="space-y-3">
            {q.data?.needs.filter((n) => n.need.status !== "done" && n.need.status !== "cancelled").map((n) => (
              <NeedCard key={n.need.id} need={n.need} seniorName={n.seniorName}  />
            ))}
            {q.data && !q.data.needs.filter((n) => n.need.status !== "done" && n.need.status !== "cancelled").length ? (
              <EmptyState icon={<HandHeart className="size-6" aria-hidden />} title="Nothing pending" body="When your parent needs a nurse, a lab test, a driver or groceries, ask here and a coordinator will arrange it." action={<Button onClick={() => setOpen(true)}>Ask for help</Button>} />
            ) : null}
          </div>
        </section>
        <section>
          <h2 className="type-h2 mb-3 text-ink">Bookings</h2>
          <div className="space-y-3">
            {q.data?.bookings.length ? q.data.bookings.map((b) => (
              <BookingCard key={b.booking.id} booking={{ ...b.booking, vendorName: b.vendorName, vendorKind: b.vendorKind, seniorName: senior?.preferredName }} />
            )) : <p className="type-sm text-ink-2">No bookings yet.</p>}
          </div>
        </section>
        <section>
          <h2 className="type-h2 mb-3 text-ink">Completed</h2>
          <div className="space-y-3">
            {q.data?.needs.filter((n) => n.need.status === "done" || n.need.status === "cancelled").slice(0, 6).map((n) => <NeedCard key={n.need.id} need={n.need} seniorName={n.seniorName} />)}
            {!q.data?.needs.filter((n) => n.need.status === "done").length ? <p className="type-sm text-ink-2">Completed requests will be kept here with the visit note.</p> : null}
          </div>
        </section>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Ask for help at home"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button loading={create.isPending} onClick={() => { setError(null); if (!senior) return; create.mutate({ seniorId: senior.id, kind, details }); }}>Send to my coordinator</Button></div>}
      >
        <div className="space-y-4">
          <Field label="What is needed?" htmlFor="need-kind">
            <Select id="need-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
              {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
            </Select>
          </Field>
          <Field label="Tell the coordinator" htmlFor="need-details" hint="For example: BP check after the new tablet, tomorrow morning, third floor, lift available.">
            <Textarea id="need-details" rows={4} value={details} onChange={(e) => setDetails(e.target.value)} />
          </Field>
          {error ? <p role="alert" className="rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{error}</p> : null}
          <p className="type-sm text-ink-2">Your coordinator will reply with a suggested vendor and price before booking. Kaalaji never sends anyone without your approval.</p>
        </div>
      </Modal>
    </AppShell>
  );
}
