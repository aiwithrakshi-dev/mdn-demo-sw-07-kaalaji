/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useState } from "react";
import { Check, ClipboardList, MapPin, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { VendorShell } from "@/components/shells";
import { Button, Card, EmptyState, ErrorState, Field, Modal, PageHeader, Skeleton, StatusPill, Textarea } from "@/components/kj";
import { fmtDate, fmtTime } from "@/hooks/useFamily";

export default function VendorPortal() {
  const q = trpc.vendor.overview.useQuery();
  const utils = trpc.useUtils();
  const respond = trpc.vendor.respond.useMutation({ onSuccess: () => utils.vendor.overview.invalidate() });
  const [completeId, setCompleteId] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const complete = trpc.vendor.complete.useMutation({
    onSuccess: () => { setCompleteId(null); setNote(""); utils.vendor.overview.invalidate(); },
    onError: (e) => setErr(e.message),
  });

  return (
    <VendorShell>
      <PageHeader eyebrow="Vendor portal" title={q.data?.vendor.name ?? "Your visits"} subtitle="Accept a visit, decline if you cannot make it, and write a short note when it is done. Families see the note; they never see your documents." />
      {q.isLoading ? <Skeleton className="h-72 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {q.data ? (
        <div className="space-y-6">
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="type-h3 text-ink">{q.data.vendor.name}</p>
              <p className="type-sm text-ink-2">{q.data.vendor.kind} · {(q.data.vendor.areas ?? []).join(", ")} · {q.data.vendor.contact}</p>
            </div>
            <StatusPill tone={q.data.vendor.verified ? "good" : "watch"}>{q.data.vendor.verified ? "Verified" : "Verification pending"}</StatusPill>
          </Card>

          <section>
            <h2 className="type-h2 mb-3 flex items-center gap-2 text-ink"><ClipboardList className="size-5 text-primary" aria-hidden /> New requests</h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {q.data.requests.map((r) => (
                <Card key={r.booking.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="type-h3 text-ink">{r.seniorName} · {r.needKind ?? "visit"}</p>
                      <p className="type-sm flex items-center gap-1 text-ink-2"><MapPin className="size-4" aria-hidden /> {r.area} · {r.familyName}</p>
                      <p className="type-sm text-ink-2">{fmtDate(r.booking.slotStart)} · {fmtTime(r.booking.slotStart)} – {fmtTime(r.booking.slotEnd)}</p>
                    </div>
                    <p className="type-h2 text-ink">₹{r.booking.priceShown}</p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" loading={respond.isPending} onClick={() => respond.mutate({ bookingId: r.booking.id, status: "accepted" })} icon={<Check className="size-4" aria-hidden />}>Accept visit</Button>
                    <Button size="sm" variant="secondary" onClick={() => respond.mutate({ bookingId: r.booking.id, status: "declined" })} icon={<X className="size-4" aria-hidden />}>Cannot make it</Button>
                  </div>
                </Card>
              ))}
              {!q.data.requests.length ? <EmptyState title="No new requests" body="A new visit request from the coordinator will appear here." /> : null}
            </div>
          </section>

          <section>
            <h2 className="type-h2 mb-3 text-ink">Accepted visits</h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {q.data.accepted.map((r) => (
                <Card key={r.booking.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="type-h3 text-ink">{r.seniorName}</p>
                      <p className="type-sm text-ink-2">{r.area} · {fmtDate(r.booking.slotStart)} · {fmtTime(r.booking.slotStart)}</p>
                    </div>
                    <StatusPill tone="info">Accepted</StatusPill>
                  </div>
                  <Button size="sm" className="mt-3" onClick={() => { setCompleteId(r.booking.id); setErr(null); }}>Write visit note</Button>
                </Card>
              ))}
              {!q.data.accepted.length ? <p className="type-sm text-ink-2">No accepted visits right now.</p> : null}
            </div>
          </section>

          <section>
            <h2 className="type-h2 mb-3 text-ink">Past visits</h2>
            <div className="space-y-2">
              {q.data.completed.map((r) => (
                <Card key={r.booking.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[15px] font-semibold text-ink">{r.seniorName} · {fmtDate(r.booking.slotStart)}</p>
                    <StatusPill tone={r.booking.status === "completed" ? "good" : "neutral"}>{r.booking.status === "completed" ? "Visit completed" : r.booking.status === "declined" ? "Declined" : r.booking.status === "cancelled" ? "Cancelled" : r.booking.status}</StatusPill>
                  </div>
                  {r.booking.visitNote ? <p className="type-sm mt-1 text-ink-2">{r.booking.visitNote}</p> : null}
                </Card>
              ))}
              {!q.data.completed.length ? <p className="type-sm text-ink-2">Completed visits will be listed here with your note.</p> : null}
            </div>
          </section>
        </div>
      ) : null}

      <Modal open={completeId !== null} onClose={() => setCompleteId(null)} title="Visit note" footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setCompleteId(null)}>Cancel</Button><Button loading={complete.isPending} onClick={() => { setErr(null); if (completeId) complete.mutate({ bookingId: completeId, note }); }}>Mark completed</Button></div>}>
        <Field label="What did you do, and what did you notice?" htmlFor="visit-note" hint="Written for the family, in plain language. At least five characters. Do not include a diagnosis.">
          <Textarea id="visit-note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Checked BP as asked; 128/82. She had eaten breakfast. Will come again if the doctor asks." />
        </Field>
        {err ? <p role="alert" className="mt-2 rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{err}</p> : null}
      </Modal>
    </VendorShell>
  );
}
