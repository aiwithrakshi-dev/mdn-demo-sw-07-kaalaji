/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "wouter";
import { AlertTriangle, ArrowLeft, CheckCircle2, Phone, PhoneOff, Send, Volume2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { PublicShell } from "@/components/shells";
import { Button, Card, Credit, Input, LinkButton, SafetyNotice, StatusPill, WHATSAPP_LINK } from "@/components/kj";
import { PhoneFrame } from "@/components/care";
import { LANGUAGES, type Language } from "@shared/scripts";
import { cn } from "@/lib/utils";

type Prompt = {
  callId: number;
  status: "in_progress" | "ended";
  step: string;
  line: string;
  replies: string[];
  keypad: { key: string; label: string }[];
  medicineId?: number;
  done: boolean;
  outcome?: "answered" | "red_flag" | "paused" | "declined";
  summary?: string;
};

type Turn = { role: "kaalaji" | "senior"; text: string };

export default function PhoneSimulator() {
  const { slug = "" } = useParams<{ slug: string }>();
  const senior = trpc.simulator.senior.useQuery({ slug }, { enabled: Boolean(slug) });
  const [language, setLanguage] = useState<Language | null>(null);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speak, setSpeak] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const lang = language ?? (senior.data?.language as Language | undefined) ?? "en";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns]);

  useEffect(() => {
    if (!speak || !prompt?.line || !("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(prompt.line);
    u.lang = lang === "kn" ? "kn-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    u.rate = 0.95;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return () => speechSynthesis.cancel();
  }, [prompt?.line, speak, lang]);

  const apply = (p: Prompt, said?: string) => {
    setTurns((t) => {
      const next = said ? [...t, { role: "senior" as const, text: said }] : t;
      return p.line ? [...next, { role: "kaalaji" as const, text: p.line }] : next;
    });
    setPrompt(p);
  };

  const start = trpc.simulator.start.useMutation({
    onMutate: () => { setBusy(true); setError(null); setTurns([]); },
    onSuccess: (p) => apply(p as Prompt),
    onError: (e) => setError(e.message),
    onSettled: () => setBusy(false),
  });
  const reply = trpc.simulator.reply.useMutation({
    onMutate: () => { setBusy(true); setError(null); },
    onSuccess: (p, vars) => { apply(p as Prompt, vars.text); setText(""); },
    onError: (e) => setError(e.message),
    onSettled: () => setBusy(false),
  });
  const keypad = trpc.simulator.keypad.useMutation({
    onMutate: () => { setBusy(true); setError(null); },
    onSuccess: (p, vars) => apply(p as Prompt, `[Pressed ${vars.key}]`),
    onError: (e) => setError(e.message),
    onSettled: () => setBusy(false),
  });
  const hangup = trpc.simulator.hangup.useMutation();

  const end = () => {
    if (prompt?.callId) hangup.mutate({ callId: prompt.callId });
    setPrompt((p) => p ? { ...p, status: "ended", done: true, outcome: p.outcome ?? "declined", summary: "You ended the call. In a real check-in, a hang-up is logged and the coordinator follows up." } : p);
    speechSynthesis?.cancel();
  };

  if (senior.isLoading) {
    return <PublicShell><div className="container-kj py-20"><p className="type-body text-ink-2">Opening the simulator…</p></div></PublicShell>;
  }
  if (!senior.data) {
    return (
      <PublicShell>
        <div className="container-kj py-20 text-center">
          <h1 className="type-h1 text-ink">This parent is not in the simulator</h1>
          <p className="type-body mt-2 text-ink-2">Choose one of the demo parents below, or return to the home page.</p>
          <div className="mt-6"><LinkButton href="/">Back to the home page</LinkButton></div>
        </div>
      </PublicShell>
    );
  }

  const s = senior.data;
  const ended = prompt?.status === "ended";
  const urgent = prompt?.outcome === "red_flag";
  const successful = prompt?.outcome === "answered";
  const paused = prompt?.outcome === "paused";

  return (
    <PublicShell>
      <div className="container-kj py-8 md:py-12">
        <Link href="/" className="type-sm inline-flex items-center gap-1 font-semibold text-primary hover:underline"><ArrowLeft className="size-4" aria-hidden /> Back to Kaalaji</Link>
        <div className="mt-4 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="eyebrow text-primary">Phone simulator</p>
            <h1 className="type-h1 mt-2 text-ink">Answer the morning call.</h1>
            <p className="type-body mt-3 text-ink-2">
              This is a faithful simulation of the check-in script. Choose a language, press call, and reply in your own words. Try saying “I fell”, “chest pain”, or “please don’t call tomorrow” to see how Kaalaji behaves.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setLanguage(l.code)}
                  className={cn("rounded-full border px-3 py-1.5 text-[14px] font-semibold", lang === l.code ? "border-primary bg-primary text-on-primary" : "border-line bg-surface text-ink-2")}
                >
                  {l.native}
                </button>
              ))}
            </div>
            <Card className="mt-5 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="type-label text-ink-2">Calling</p>
                  <p className="type-h2 text-ink">{s.preferredName}</p>
                  <p className="type-sm text-ink-2">{s.area} · {s.familyName}</p>
                </div>
                <StatusPill tone={s.allowed ? "good" : "watch"}>{s.allowed ? `Call window ${s.callTime}` : s.reason === "paused" ? "Paused" : "No consent"}</StatusPill>
              </div>
              <p className="type-sm mt-3 text-ink-2">Language: {LANGUAGES.find((l) => l.code === lang)?.label}. Calls in this demo happen in the browser; no real phone rings.</p>
              {!s.allowed ? <p className="type-sm mt-2 rounded-[8px] bg-watch-soft p-2 text-ink">{s.pausedUntil ? `Calls are paused until ${s.pausedUntil}. The simulator will respect the pause.` : "This parent has not given consent, so the simulator will not begin a check-in."}</p> : null}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => start.mutate({ slug: s.slug, language: lang })} loading={busy && !prompt} icon={<Phone className="size-4" aria-hidden />} disabled={Boolean(prompt && !ended)}>Start the call</Button>
                {prompt && !ended ? <Button variant="destructive" onClick={end} icon={<PhoneOff className="size-4" aria-hidden />}>End call</Button> : null}
                <label className="flex h-12 items-center gap-2 rounded-[14px] border border-line px-3 text-[14px] font-medium text-ink-2">
                  <input type="checkbox" checked={speak} onChange={(e) => setSpeak(e.target.checked)} className="size-4 accent-[var(--primary)]" />
                  <Volume2 className="size-4" aria-hidden /> Speak aloud
                </label>
              </div>
              {error ? <p role="alert" className="mt-3 rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{error}</p> : null}
            </Card>
            <div className="mt-5"><SafetyNotice compact /></div>
            <p className="type-sm mt-4 text-ink-2">Prefer the family view? <Link href="/app" className="font-semibold text-primary underline">Open the demo family app</Link> after the call to see the check-in appear. Or WhatsApp us on <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">+91 8861 241984</a>.</p>
          </div>

          <div>
            <PhoneFrame label={prompt ? (ended ? "Call ended" : "Call in progress") : "Ready to call"}>
              <div className="flex h-full flex-col">
                <div className="border-b border-line px-4 pb-3 text-center">
                  <p className="type-label text-ink-2">Kaalaji · incoming check-in</p>
                  <p className="type-h3 text-ink">{s.preferredName}</p>
                  <p className="type-sm text-ink-2">{lang === "kn" ? "ಕನ್ನಡ" : lang === "hi" ? "हिन्दी" : "English"} · {s.callTime} IST</p>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4" aria-live="polite">
                  {!turns.length ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                      <span className="flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary"><Phone className="size-7" aria-hidden /></span>
                      <p className="type-body text-ink">The phone is quiet.</p>
                      <p className="type-sm max-w-[240px] text-ink-2">Press “Start the call” to hear the first line of the script.</p>
                    </div>
                  ) : null}
                  {turns.map((t, i) => (
                    <div key={i} className={cn("max-w-[85%] rounded-[14px] px-3 py-2 text-[15px] leading-6", t.role === "kaalaji" ? "bg-surface-2 text-ink" : "ml-auto bg-primary text-on-primary")}>
                      <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-wide opacity-70">{t.role === "kaalaji" ? "Kaalaji" : "You"}</p>
                      {t.text}
                    </div>
                  ))}
                  {prompt && ended ? (
                    <div className={cn("rounded-[14px] border p-3 text-[14px] leading-6", urgent ? "border-urgent/40 bg-urgent-soft text-ink" : successful ? "border-primary/40 bg-primary-soft text-ink" : "border-line bg-surface-2 text-ink")}>
                      <p className="flex items-center gap-2 font-semibold">
                        {urgent ? <AlertTriangle className="size-4 text-urgent" aria-hidden /> : successful ? <CheckCircle2 className="size-4 text-primary" aria-hidden /> : <PhoneOff className="size-4" aria-hidden />}
                        {urgent ? "Urgent alert raised" : successful ? "Check-in complete" : paused ? "Calls paused" : "Call ended"}
                      </p>
                      <p className="mt-1">{prompt.summary ?? prompt.line}</p>
                    </div>
                  ) : null}
                  <div ref={endRef} />
                </div>
                {prompt && !ended ? (
                  <div className="border-t border-line p-3">
                    <div className="flex flex-wrap gap-1.5">
                      {prompt.replies.slice(0, 4).map((r) => (
                        <button key={r} onClick={() => reply.mutate({ callId: prompt.callId, text: r, language: lang })} disabled={busy} className="rounded-full border border-line bg-surface px-2.5 py-1 text-[13px] text-ink hover:border-primary disabled:opacity-50">{r}</button>
                      ))}
                    </div>
                    <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) reply.mutate({ callId: prompt.callId, text: text.trim(), language: lang }); }} className="mt-2 flex gap-2">
                      <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something…" aria-label="Your reply" className="h-11" />
                      <Button type="submit" size="sm" className="h-11" loading={busy} icon={<Send className="size-4" aria-hidden />}>Say</Button>
                    </form>
                    {prompt.keypad.length ? (
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        {prompt.keypad.map((k) => <button key={k.key} onClick={() => keypad.mutate({ callId: prompt.callId, key: k.key })} className="rounded-[8px] bg-surface-2 px-2 py-1.5 text-[13px] font-medium text-ink hover:bg-line">{k.key} · {k.label}</button>)}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="border-t border-line p-3 text-center">
                    <p className="text-[12px] text-ink-2">Simulated call · no real number is dialled</p>
                    <p className="mt-1 text-[11px] font-semibold text-ink-2">Kaalaji · mydesignnexus</p>
                  </div>
                )}
              </div>
            </PhoneFrame>
            <div className="mt-4"><Credit /></div>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
