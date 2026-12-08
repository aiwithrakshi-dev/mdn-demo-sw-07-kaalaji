/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { AlertTriangle, BellRing, CalendarCheck, Check, CheckCircle2, Circle, Clock, MapPin, MessageSquareQuote, PauseCircle, Phone, Play, ShieldCheck, Square, Truck, X, FlaskConical, Stethoscope, Activity, ShoppingBasket, UserRound } from "lucide-react";
import { Button, Card, Credit, LEVEL_LABEL, LEVEL_TONE, MoodChip, SafetyNotice, StatusPill, TimeZonePair } from "./kj";
import { cn } from "@/lib/utils";

/* ---------- Lit window ---------- */

export function LitWindow({ lit, size = 44 }: { lit: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden="true">
      <path d="M6 21 L22 7 L38 21 V38 H6 Z" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="18" y="23" width="8" height="8" rx="1" fill={lit ? "#F5D98B" : "var(--surface-2)"} stroke={lit ? "#D9AE45" : "var(--line)"} strokeWidth="1" />
      {lit ? <circle cx="22" cy="27" r="13" fill="#F5D98B" opacity="0.18" /> : null}
    </svg>
  );
}

/* ---------- Today ---------- */

type TodayData = {
  senior: { id: number; preferredName: string; area: string; slug: string; callsPausedUntil: string | Date | null };
  checkin: { id: number; mood: string; moodReasonWords: string | null; message: string | null; time: string; redFlags: string[] | null } | null;
  medicines: { visible: boolean; taken: number; scheduled: number };
  message: { body: string } | null;
  hiddenMessage: boolean;
  alerts: { id: number; level: string; summary: string; status: string }[];
  bookings: { id: number; vendorName: string; status: string; slotStart: string | Date }[];
  trend: { day: string; mood: string }[];
};

export function TodayCard({ data, memberZone, onView }: { data: TodayData; memberZone: string; onView?: () => void }) {
  const name = data.senior.preferredName.split(" ")[0];
  const answered = Boolean(data.checkin);
  const paused = data.senior.callsPausedUntil && new Date(data.senior.callsPausedUntil) > new Date();
  const moodText = data.checkin?.mood === "good" ? "well" : data.checkin?.mood === "low" ? "a little low" : "okay";
  return (
    <Card className="overflow-hidden">
      <div className="flex items-start gap-4 p-4 pb-0">
        <div className={cn("flex size-14 shrink-0 items-center justify-center rounded-[14px]", answered ? "bg-primary-soft" : "bg-surface-2")}>
          <LitWindow lit={answered} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="type-sm text-ink-2">{data.senior.area}</p>
          <p className="type-today text-ink">
            {paused ? `${name}'s calls are paused` : answered ? `${name} is ${moodText} today` : `${name}'s check-in is due`}
          </p>
          {answered && data.checkin ? (
            <p className="type-sm mt-0.5 text-ink-2">
              Checked in at {data.checkin.time}
              {memberZone !== "Asia/Kolkata" ? ` · ${new Date().toLocaleTimeString("en-IN", { timeZone: memberZone, hour: "numeric", minute: "2-digit", hour12: true })} your time` : ""}
            </p>
          ) : (
            <p className="type-sm mt-0.5 text-ink-2">{paused ? "The family asked for a pause. Kaalaji will not ring until it ends." : "The call is scheduled for the morning window. You can try it in the simulator."}</p>
          )}
        </div>
      </div>
      <div className="space-y-3 p-4">
        {data.checkin ? <MoodChip mood={data.checkin.mood} words={data.checkin.moodReasonWords} /> : null}
        <div className="flex flex-wrap items-center gap-3">
          {data.medicines.visible ? (
            <StatusPill tone={data.medicines.scheduled > 0 && data.medicines.taken >= data.medicines.scheduled ? "good" : "watch"} icon={<Check className="size-3.5" aria-hidden />}>
              {data.medicines.taken} of {data.medicines.scheduled} doses taken
            </StatusPill>
          ) : (
            <StatusPill tone="neutral">{name} has chosen not to share medicines</StatusPill>
          )}
          {data.alerts.length ? <StatusPill tone={LEVEL_TONE[data.alerts[0].level] ?? "high"} icon={<BellRing className="size-3.5" aria-hidden />}>{data.alerts.length} alert{data.alerts.length > 1 ? "s" : ""}</StatusPill> : null}
        </div>
        {data.checkin?.message ? (
          <blockquote className="flex gap-2 rounded-[8px] bg-surface-2 p-3 text-[15px] leading-6 text-ink">
            <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>“{data.checkin.message}”</span>
          </blockquote>
        ) : data.hiddenMessage ? (
          <p className="type-sm rounded-[8px] bg-surface-2 p-3 text-ink-2">{name} shared a message only with the people she chose.</p>
        ) : null}
        {data.bookings.length ? (
          <p className="type-sm flex items-center gap-2 text-ink-2">
            <CalendarCheck className="size-4 text-info" aria-hidden />
            Next: {data.bookings[0].vendorName} · {new Date(data.bookings[0].slotStart).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {onView ? <Button variant="secondary" size="sm" onClick={onView}>See the check-in</Button> : null}
          <Link href={`/phone/${data.senior.slug}`} className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-line bg-surface px-3 text-[14px] font-semibold text-ink hover:bg-surface-2">
            <Phone className="size-4" aria-hidden /> Try the call
          </Link>
        </div>
      </div>
    </Card>
  );
}

/* ---------- Mood trend ---------- */

export function MoodTrend({ data }: { data: { day: string; mood: string }[] }) {
  if (!data.length) return <p className="type-sm text-ink-2">No check-ins to show yet.</p>;
  const score = (m: string) => (m === "good" ? 3 : m === "okay" ? 2 : m === "low" ? 1 : 0);
  const w = 280;
  const h = 64;
  const step = data.length > 1 ? w / (data.length - 1) : w;
  const points = data.map((d, i) => `${i * step},${h - (score(d.mood) / 3) * (h - 12) - 6}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-16 w-full" role="img" aria-label={`Mood over the last ${data.length} check-ins`}>
        <polyline points={points} fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <circle key={i} cx={i * step} cy={h - (score(d.mood) / 3) * (h - 12) - 6} r="2.5" fill={d.mood === "low" ? "var(--mood-low)" : "var(--primary)"} />
        ))}
      </svg>
      <div className="flex justify-between type-sm text-ink-2">
        <span>{data[0].day.slice(5)}</span>
        <span>Good on {data.filter((d) => d.mood === "good").length} of {data.length}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

/* ---------- Dose grid ---------- */

export function DoseGrid({ medicines, doses }: { medicines: { id: number; name: string; strength: string; times: string[] }[]; doses: { medicineId: number; status: string; scheduledAt: string | Date }[] }) {
  const days = useMemo(() => Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  }), []);
  if (!medicines.length) return <p className="type-sm text-ink-2">No medicines added yet.</p>;
  const cell = (medId: number, day: Date, time?: string) => {
    const same = doses.filter((d) => {
      const dd = new Date(d.scheduledAt);
      return d.medicineId === medId && dd.toDateString() === day.toDateString();
    });
    if (!same.length) return { status: "none" };
    return { status: same[same.length - 1].status };
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-separate border-spacing-y-1 text-left">
        <caption className="sr-only">Doses for each medicine over the last seven days</caption>
        <thead>
          <tr className="type-label text-ink-2">
            <th scope="col" className="w-40 pb-1 font-semibold">Medicine</th>
            {days.map((d) => (
              <th key={d.toISOString()} scope="col" className="pb-1 text-center font-semibold">
                {d.toLocaleDateString("en-IN", { weekday: "short" })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {medicines.map((m) => (
            <tr key={m.id}>
              <th scope="row" className="pr-2 text-[14px] font-semibold text-ink">
                {m.name} <span className="font-normal text-ink-2">{m.strength}</span>
              </th>
              {days.map((d) => {
                const c = cell(m.id, d);
                return (
                  <td key={d.toISOString()} className="text-center">
                    <span
                      title={`${m.name}: ${c.status === "none" ? "no dose logged" : c.status}`}
                      className={cn(
                        "inline-flex size-8 items-center justify-center rounded-[8px]",
                        c.status === "taken" && "bg-primary-soft text-primary",
                        c.status === "missed" && "bg-watch-soft text-watch",
                        c.status === "unsure" && "bg-surface-2 text-ink-2",
                        c.status === "none" && "border border-dashed border-line text-ink-2/50",
                      )}
                    >
                      {c.status === "taken" ? <Check className="size-4" aria-hidden /> : c.status === "missed" ? <X className="size-4" aria-hidden /> : c.status === "unsure" ? <span aria-hidden>?</span> : <span aria-hidden>·</span>}
                      <span className="sr-only">{c.status}</span>
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex flex-wrap gap-4 type-sm text-ink-2">
        <span className="flex items-center gap-1"><Check className="size-4 text-primary" aria-hidden /> Taken</span>
        <span className="flex items-center gap-1"><X className="size-4 text-watch" aria-hidden /> Missed</span>
        <span className="flex items-center gap-1"><span aria-hidden>?</span> Unsure</span>
      </div>
    </div>
  );
}

/* ---------- Call player ---------- */

type Line = { role: "kaalaji" | "senior"; text: string; step: string; at?: string };

export function CallPlayer({ transcript, language = "en", title = "Listen to the call" }: { transcript: Line[]; language?: string; title?: string }) {
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  const stopped = useRef(false);
  const voiceLang = language === "kn" ? "kn-IN" : language === "hi" ? "hi-IN" : "en-IN";

  const speak = (text: string, role: "kaalaji" | "senior") =>
    new Promise<void>((resolve) => {
      if (!("speechSynthesis" in window)) return resolve();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voiceLang;
      u.rate = 0.95;
      u.pitch = role === "kaalaji" ? 1.05 : 0.95;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      speechSynthesis.speak(u);
    });

  const stop = () => {
    stopped.current = true;
    setPlaying(false);
    setActive(-1);
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  };

  useEffect(() => () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); }, []);

  const play = async () => {
    if (playing) return stop();
    stopped.current = false;
    setPlaying(true);
    for (let i = 0; i < transcript.length; i++) {
      if (stopped.current) break;
      setActive(i);
      await speak(transcript[i].text, transcript[i].role);
    }
    setPlaying(false);
    setActive(-1);
  };

  return (
    <div className="rounded-[14px] border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <div>
          <p className="type-h3 text-ink">{title}</p>
          <p className="type-sm text-ink-2">Replayed by voice from the saved transcript. No recording leaves the family.</p>
        </div>
        <Button onClick={play} variant={playing ? "secondary" : "primary"} icon={playing ? <Square className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}>
          {playing ? "Stop" : "Play the call"}
        </Button>
      </div>
      <ol tabIndex={0} aria-label="Alert timeline" className="max-h-80 space-y-3 overflow-y-auto p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" aria-live="polite">
        {transcript.map((l, i) => (
          <li key={i} className={cn("flex gap-3 rounded-[8px] p-2 transition-colors", active === i && "bg-primary-soft")}>
            <span className={cn("mt-1 flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold", l.role === "kaalaji" ? "bg-primary text-on-primary" : "bg-surface-2 text-ink")}>
              {l.role === "kaalaji" ? "K" : "P"}
            </span>
            <div>
              <p className="type-label text-ink-2">{l.role === "kaalaji" ? "Kaalaji" : "Parent"}</p>
              <p className="type-body text-ink" lang={language}>{l.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------- Escalation ---------- */

export type Step = { id: number; step: number; recipientName: string; recipientRole: string; channel: string; sentAt: string | Date | null; acknowledgedAt: string | Date | null };

export function EscalationChain({ steps }: { steps: Step[] }) {
  if (!steps.length) return <p className="type-sm text-ink-2">No escalation steps recorded.</p>;
  return (
    <ol className="relative space-y-4 border-l border-line pl-5">
      {steps.map((s) => (
        <li key={s.id} className="relative">
          <span className={cn("absolute -left-[27px] top-1 flex size-3 items-center justify-center rounded-full ring-4 ring-surface", s.acknowledgedAt ? "bg-primary" : s.sentAt ? "bg-watch" : "bg-line")} aria-hidden />
          <p className="text-[15px] font-semibold text-ink">{s.recipientName} <span className="font-normal text-ink-2">· {s.recipientRole}</span></p>
          <p className="type-sm text-ink-2">
            {s.sentAt ? `Notified by ${s.channel} at ${new Date(s.sentAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}` : "Waiting its turn in the chain"}
            {s.acknowledgedAt ? ` · acknowledged ${new Date(s.acknowledgedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}` : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Alert card ---------- */

type AlertLike = {
  id: number; level: string; kind: string; summary: string; status: string; createdAt: string | Date; resolvedNote?: string | null; resolvedBy?: string | null; resolvedAt?: string | Date | null;
};

export function AlertCard({
  alert,
  seniorName,
  steps,
  address,
  onAcknowledge,
  onResolve,
  busy,
  showChain = true,
}: {
  alert: AlertLike;
  seniorName?: string;
  steps?: Step[];
  address?: string | null;
  onAcknowledge?: () => void;
  onResolve?: (note: string) => void;
  busy?: boolean;
  showChain?: boolean;
}) {
  const [note, setNote] = useState("");
  const tone = LEVEL_TONE[alert.level] ?? "high";
  return (
    <Card className={cn("p-4", alert.level === "urgent" && "border-urgent/40")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", alert.level === "urgent" ? "bg-urgent-soft text-urgent" : alert.level === "high" ? "bg-high-soft text-high" : "bg-watch-soft text-watch")}>
            {alert.level === "urgent" ? <AlertTriangle className="size-5" aria-hidden /> : <BellRing className="size-5" aria-hidden />}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone={tone}>{LEVEL_LABEL[alert.level] ?? alert.level}</StatusPill>
              <StatusPill tone={alert.status === "resolved" ? "good" : alert.status === "acknowledged" ? "info" : "neutral"}>
                {alert.status === "resolved" ? "Resolved" : alert.status === "acknowledged" ? "Acknowledged" : "Open"}
              </StatusPill>
              <span className="type-sm text-ink-2">
                {new Date(alert.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST
              </span>
            </div>
            <p className="type-body mt-2 text-ink">
              {seniorName ? <span className="font-semibold">{seniorName}: </span> : null}
              {alert.summary}
            </p>
            {address ? <p className="type-sm mt-1 flex items-center gap-1 text-ink-2"><MapPin className="size-4" aria-hidden /> {address}</p> : null}
          </div>
        </div>
      </div>

      {alert.level === "urgent" ? (
        <div className="mt-3 rounded-[8px] border border-urgent/30 bg-urgent-soft p-3">
          <p className="text-[15px] font-semibold text-urgent">If this is happening now: call 112.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href="tel:112" className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-urgent px-3 text-[14px] font-semibold text-white"><Phone className="size-4" aria-hidden /> Call 112</a>
            <a href="tel:14416" className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-urgent/30 bg-surface px-3 text-[14px] font-semibold text-urgent"><Phone className="size-4" aria-hidden /> Tele-MANAS 14416</a>
          </div>
          <p className="type-sm mt-2 text-urgent">Kaalaji is not an emergency service. The family and coordinator have been notified.</p>
        </div>
      ) : null}

      {showChain && steps?.length ? (
        <details className="mt-4 rounded-[8px] bg-surface-2 p-3">
          <summary className="cursor-pointer type-label text-ink">Who was told, and when</summary>
          <div className="mt-3"><EscalationChain steps={steps} /></div>
        </details>
      ) : null}

      {alert.status === "resolved" ? (
        <div className="mt-3 rounded-[8px] bg-primary-soft p-3">
          <p className="type-label text-primary">Resolved by {alert.resolvedBy} · {alert.resolvedAt ? new Date(alert.resolvedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : ""}</p>
          <p className="type-sm mt-1 text-ink">{alert.resolvedNote}</p>
        </div>
      ) : null}

      {alert.status !== "resolved" && onAcknowledge ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {alert.status === "open" ? <Button size="sm" onClick={onAcknowledge} loading={busy}>I'm on it</Button> : null}
        </div>
      ) : null}

      {alert.status !== "resolved" && onResolve ? (
        <form
          className="mt-4 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim().length >= 10) onResolve(note.trim());
          }}
        >
          <label htmlFor={`resolve-${alert.id}`} className="type-label text-ink">Resolution note</label>
          <textarea
            id={`resolve-${alert.id}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What happened, who was reached, and what was done?"
            className="min-h-20 w-full rounded-[8px] border border-line bg-surface p-3 text-[15px] text-ink"
          />
          <Button type="submit" size="sm" variant="secondary" disabled={note.trim().length < 10} loading={busy}>
            Close with this note
          </Button>
          {note.trim().length < 10 ? <p className="type-sm text-ink-2">An alert closes only with a person's note.</p> : null}
        </form>
      ) : null}
    </Card>
  );
}

/* ---------- Needs, bookings, vendors ---------- */

const NEED_ICON: Record<string, ReactNode> = {
  lab: <FlaskConical className="size-5" aria-hidden />,
  nurse: <Stethoscope className="size-5" aria-hidden />,
  driver: <Truck className="size-5" aria-hidden />,
  physio: <Activity className="size-5" aria-hidden />,
  groceries: <ShoppingBasket className="size-5" aria-hidden />,
  doctor: <UserRound className="size-5" aria-hidden />,
};

const NEED_LABEL: Record<string, string> = { lab: "Lab test", nurse: "Nurse visit", driver: "Driver", physio: "Physiotherapy", groceries: "Groceries", doctor: "Doctor visit" };

export function NeedCard({ need, seniorName, action }: { need: { id: number; kind: string; details: string | null; status: string; requestedBy: string; createdAt: string | Date }; seniorName?: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-wrap items-start gap-3 p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-info-soft text-info">{NEED_ICON[need.kind] ?? <Stethoscope className="size-5" aria-hidden />}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="type-h3 text-ink">{NEED_LABEL[need.kind] ?? need.kind}</p>
          <StatusPill tone={need.status === "open" ? "watch" : need.status === "booked" ? "info" : "good"}>{need.status === "open" ? "Waiting for the coordinator" : need.status === "booked" ? "Booked" : need.status === "done" ? "Done" : "Cancelled"}</StatusPill>
        </div>
        {seniorName ? <p className="type-sm text-ink-2">For {seniorName}</p> : null}
        <p className="type-body mt-1 text-ink">{need.details}</p>
        <p className="type-sm mt-1 text-ink-2">Asked by {need.requestedBy} · {new Date(need.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</p>
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
    </Card>
  );
}

export function BookingCard({ booking, action }: { booking: { id: number; vendorName?: string | null; vendorKind?: string | null; seniorName?: string; status: string; slotStart: string | Date; slotEnd?: string | Date; priceShown?: number; visitNote?: string | null; needKind?: string | null }; action?: ReactNode }) {
  const statusTone = booking.status === "completed" ? "good" : booking.status === "accepted" ? "info" : booking.status === "requested" ? "watch" : "neutral";
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="type-h3 text-ink">{booking.vendorName ?? "Vendor"}</p>
            <StatusPill tone={statusTone}>{booking.status === "requested" ? "Waiting for the vendor" : booking.status === "accepted" ? "Accepted" : booking.status === "completed" ? "Visit completed" : booking.status === "declined" ? "Declined" : "Cancelled"}</StatusPill>
          </div>
          <p className="type-sm mt-1 text-ink-2">
            {booking.seniorName ? `${booking.seniorName} · ` : ""}
            {new Date(booking.slotStart).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST
          </p>
          {booking.priceShown ? <p className="type-sm mt-1 text-ink">₹{booking.priceShown} · Pay the provider directly</p> : null}
          {booking.visitNote ? <p className="type-sm mt-2 rounded-[8px] bg-surface-2 p-2 text-ink">Visit note: {booking.visitNote}</p> : null}
        </div>
        {action ? <div className="flex flex-wrap gap-2">{action}</div> : null}
      </div>
    </Card>
  );
}

export function VendorCard({ vendor, action }: { vendor: { id: number; name: string; kind: string; areas: string[] | null; verified: boolean; verificationDocs: string; priceList: { item: string; price: number }[] | null; contact: string; ratingInternal: number }; action?: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="type-h3 text-ink">{vendor.name}</p>
            {vendor.verified ? <StatusPill tone="good" icon={<ShieldCheck className="size-3.5" aria-hidden />}>Verified</StatusPill> : <StatusPill tone="watch">Checks pending</StatusPill>}
          </div>
          <p className="type-sm text-ink-2 capitalize">{vendor.kind} · {vendor.areas?.join(", ")}</p>
          <ul className="mt-2 space-y-1 type-sm text-ink">
            {vendor.priceList?.map((p) => <li key={p.item}>{p.item} — ₹{p.price}</li>)}
          </ul>
          <p className="type-sm mt-2 text-ink-2">{vendor.verificationDocs}</p>
        </div>
        {action ? <div className="flex flex-wrap gap-2">{action}</div> : null}
      </div>
    </Card>
  );
}

/* ---------- Privacy ---------- */

export type Scopes = { calls: boolean; recordings: boolean; mood: boolean; medicines: boolean; healthNotes: boolean; messages: boolean };

const SCOPE_LABELS: { key: keyof Scopes; label: string; body: string }[] = [
  { key: "calls", label: "Daily calls", body: "The friendly check-in call at the chosen time." },
  { key: "mood", label: "Mood, sleep and food", body: "Their own words, shown gently on Today." },
  { key: "medicines", label: "Medicines and doses", body: "What was taken, missed or unsure. Kaalaji never changes a medicine." },
  { key: "healthNotes", label: "Health notes", body: "Free notes the family and coordinator write about her health." },
  { key: "messages", label: "Messages", body: "The little things she asks Kaalaji to pass on." },
  { key: "recordings", label: "Call transcripts", body: "Reading and replaying what was said on the call." },
];

export function PrivacyChoices({ scopes, onChange, readOnly }: { scopes: Scopes; onChange?: (s: Scopes) => void; readOnly?: boolean }) {
  return (
    <div className="space-y-3">
      {SCOPE_LABELS.map((s) => (
        <div key={s.key} className="flex items-start justify-between gap-4 rounded-[8px] bg-surface-2 p-3">
          <div>
            <p className="text-[15px] font-semibold text-ink">{s.label}</p>
            <p className="type-sm text-ink-2">{s.body}</p>
          </div>
          {readOnly ? (
            <StatusPill tone={scopes[s.key] ? "good" : "neutral"}>{scopes[s.key] ? "Shared" : "Not shared"}</StatusPill>
          ) : (
            <button
              type="button"
              role="switch"
              aria-checked={scopes[s.key]}
              aria-label={s.label}
              onClick={() => onChange?.({ ...scopes, [s.key]: !scopes[s.key] })}
              className={cn("relative mt-1 inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors", scopes[s.key] ? "border-primary bg-primary" : "border-line bg-surface")}
            >
              <span className={cn("absolute size-6 rounded-full bg-white shadow transition-transform", scopes[s.key] ? "translate-x-7" : "translate-x-1")} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------- Phone frame ---------- */

export function PhoneFrame({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="mx-auto w-full max-w-[380px]">
      <div className="relative rounded-[40px] border-[10px] border-[#1c211e] bg-[#1c211e] shadow-2">
        <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-[#1c211e]" aria-hidden />
        <div className="relative min-h-[560px] overflow-hidden rounded-[30px] bg-bg pt-8">
          {label ? <p className="px-4 pb-2 text-center text-[12px] font-semibold text-ink-2">{label}</p> : null}
          {children}
        </div>
      </div>
    </div>
  );
}

export function ConsentRecord({ record }: { record: { scopes: Scopes; givenBy: string; evidence: string | null; givenAt: string | Date } }) {
  return (
    <div className="rounded-[8px] border border-line p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-label text-ink">Consent recorded · {record.givenBy === "senior" ? "given by the parent" : "recorded by the coordinator on the parent's behalf"}</p>
        <span className="type-sm text-ink-2">{new Date(record.givenAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST</span>
      </div>
      <p className="type-sm mt-1 text-ink-2">{record.evidence}</p>
    </div>
  );
}

export function PausedNotice({ until }: { until: string | Date | null }) {
  if (!until || new Date(until) < new Date()) return null;
  return (
    <p className="flex items-center gap-2 rounded-[8px] bg-watch-soft p-3 text-[14px] font-semibold text-watch">
      <PauseCircle className="size-4" aria-hidden /> Calls paused until {new Date(until).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" })} at the parent's request.
    </p>
  );
}

export function CareFooter() {
  return (
    <footer className="mt-8 border-t border-line px-4 py-6">
      <p className="type-sm text-ink-2">Kaalaji · Design &amp; developed by <a className="underline" href="https://www.mydesignnexus.in/" target="_blank" rel="noopener noreferrer">mydesignnexus</a></p>
    </footer>
  );
}

export { Credit, Circle, CheckCircle2, Clock };
