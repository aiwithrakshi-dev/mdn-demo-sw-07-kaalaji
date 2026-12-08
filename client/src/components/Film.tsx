/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { Credit, WHATSAPP_LINK } from "./kj";
import { cn } from "@/lib/utils";

type Chapter = {
  id: string;
  title: string;
  start: number;
  duration: number;
  caption: string;
  lines: { at: number; text: string }[];
  audio?: string;
};

/**
 * The product film. Narration is pre-recorded with Manus voice and stored under
 * /film/*.mp3. If a browser cannot play audio, the captions still play in time.
 */
export const FILM_CHAPTERS: Chapter[] = [
  {
    id: "two-homes",
    title: "Two homes",
    start: 0,
    duration: 19.92,
    caption: "In Hassan, a window lights up. In Dubai, a phone lights up. One thread joins them.",
    lines: [
      { at: 0, text: "In Hassan, amma wakes before the birds and opens the verandah door." },
      { at: 7, text: "Six thousand kilometres away, in Dubai, her daughter is still in a meeting." },
      { at: 13, text: "The distance is not the problem. The silence is." },
      { at: 18, text: "Kaalaji is a thread between the two homes." },
    ],
    audio: "/film/ch1.mp3",
  },
  {
    id: "call",
    title: "The morning call",
    start: 20.72,
    duration: 23.14,
    caption: "At nine-thirty, the phone rings. A familiar voice, in Kannada, asks how she slept.",
    lines: [
      { at: 0, text: "At nine-thirty, the phone rings. It is the same gentle voice every morning." },
      { at: 7, text: "Kannada, Hindi or English — whichever feels like home." },
      { at: 13, text: "How did you sleep? Did you eat? Did you take the tablet after breakfast?" },
      { at: 19, text: "No forms. No app for amma to learn. Just a phone call." },
    ],
    audio: "/film/ch2.mp3",
  },
  {
    id: "family",
    title: "The family knows",
    start: 44.66,
    duration: 21.77,
    caption: "A check-in appears in the family app: mood, medicines, one small message.",
    lines: [
      { at: 0, text: "When the call ends, the family knows. Not everything — what amma agreed to share." },
      { at: 8, text: "A mood. A tablet taken. One line she asked to pass on: tell them not to worry." },
      { at: 15, text: "Her daughter reads it between meetings, and exhales." },
      { at: 20, text: "The window is lit. The day has begun well." },
    ],
    audio: "/film/ch3.mp3",
  },
  {
    id: "alerts",
    title: "When something is wrong",
    start: 67.23,
    duration: 22.27,
    caption: "If a call is missed or a red flag is heard, the alert climbs a chain of people — never into a void.",
    lines: [
      { at: 0, text: "Some mornings are not fine. A missed call. A word that worries us." },
      { at: 7, text: "An alert opens with one owner, and a chain of people after them." },
      { at: 13, text: "The family first. Then the coordinator. Then the emergency contact." },
      { at: 19, text: "Each step is written down, so nothing disappears into a void." },
    ],
    audio: "/film/ch4.mp3",
  },
  {
    id: "help",
    title: "Help at home",
    start: 90.3,
    duration: 19.97,
    caption: "A nurse, a lab technician, a driver — verified people, booked by the coordinator.",
    lines: [
      { at: 0, text: "Some days amma needs more than a phone call." },
      { at: 5, text: "A nurse for an injection. A lab technician for a blood test. A driver for the temple." },
      { at: 12, text: "The coordinator books verified people. The price is shown before anyone is sent." },
      { at: 18, text: "No commission hidden in the bill." },
    ],
    audio: "/film/ch5.mp3",
  },
  {
    id: "promise",
    title: "The promise",
    start: 111.07,
    duration: 15.6,
    caption: "Not a hospital. Not an emergency service. A careful, daily thread of care.",
    lines: [
      { at: 0, text: "Kaalaji is not a hospital, and not an emergency service." },
      { at: 5, text: "It is a careful call, a written record, and someone who follows up." },
      { at: 10, text: "Two homes. One thread. Every day." },
    ],
    audio: "/film/ch6.mp3",
  },
];

const TOTAL = 126.67;

function initialChapter(): number {
  if (typeof window === "undefined") return 0;
  const n = Number(new URLSearchParams(window.location.search).get("chapter"));
  return Number.isInteger(n) && n >= 1 && n <= FILM_CHAPTERS.length ? n - 1 : 0;
}

export function Film() {
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(() => FILM_CHAPTERS[initialChapter()].start);
  const [chapterIndex, setChapterIndex] = useState(initialChapter);
  const [showTranscript, setShowTranscript] = useState(false);
  const [audioOk, setAudioOk] = useState(true);
  const [seekTick, setSeekTick] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timer = useRef<number | null>(null);

  const chapter = FILM_CHAPTERS[chapterIndex];
  const caption = [...chapter.lines].reverse().find((l) => time - chapter.start >= l.at)?.text ?? chapter.lines[0].text;

  useEffect(() => {
    if (!playing) {
      if (timer.current) window.clearInterval(timer.current);
      audioRef.current?.pause();
      return;
    }
    const startedAt = Date.now() - time * 1000;
    timer.current = window.setInterval(() => {
      setTime(Math.min(TOTAL, (Date.now() - startedAt) / 1000));
    }, 200);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  useEffect(() => {
    const idx = FILM_CHAPTERS.findIndex((c) => time >= c.start && time < c.start + c.duration);
    if (idx >= 0 && idx !== chapterIndex) setChapterIndex(idx);
    if (time >= TOTAL) setPlaying(false);
  }, [time, chapterIndex]);

  useEffect(() => {
    if (!playing || !audioOk) return;
    const el = audioRef.current;
    if (!el) return;
    const target = chapter.audio;
    const offset = Math.max(0, Math.min(chapter.duration - 0.15, time - chapter.start));
    if (el.getAttribute("src") !== target) {
      el.setAttribute("src", target!);
      el.currentTime = offset;
      if (playing) el.play().catch(() => setAudioOk(false));
    } else if (Math.abs(el.currentTime - offset) > 0.6) {
      el.currentTime = offset;
      if (playing) el.play().catch(() => setAudioOk(false));
    } else if (playing && el.paused) {
      el.play().catch(() => setAudioOk(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterIndex, playing, audioOk, seekTick]);

  const jump = (seconds: number) => {
    setTime(seconds);
    const idx = FILM_CHAPTERS.findIndex((c) => seconds >= c.start && seconds < c.start + c.duration);
    if (idx >= 0) setChapterIndex(idx);
    setSeekTick((n) => n + 1);
  };

  return (
    <section id="film" className="scroll-mt-20 border-y border-line bg-surface">
      <div className="container-kj py-10 md:py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-primary">The product film · 2 min 7 s</p>
            <h2 className="type-h1 mt-2 text-ink">Two homes, one thread</h2>
            <p className="type-body mt-1 max-w-2xl text-ink-2">A short film about an ordinary morning in Hassan and the daughter in Dubai who waits for it.</p>
          </div>
          <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="type-sm inline-flex min-h-6 items-center font-semibold text-primary hover:underline">Questions? WhatsApp +91 8861 241984</a>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
          <div className="relative overflow-hidden rounded-[14px] border border-line bg-[#14201b] shadow-2">
            <div className="relative aspect-video">
              <FilmScene time={time} />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 pt-14 md:p-6">
                <p className="mx-auto max-w-2xl text-center text-[16px] leading-6 font-medium text-white md:text-[19px] md:leading-7" aria-live="polite">{caption}</p>
              </div>
              <div className="absolute right-3 top-3 flex items-center gap-2">
                <span className="rounded-[8px] bg-black/45 px-2 py-1 text-[11px] font-semibold tracking-wide text-white/90">Kaalaji · mydesignnexus</span>
              </div>
              <button
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "Pause film" : "Play film"}
                className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"
              >
                {playing ? <Pause className="size-7" aria-hidden /> : <Play className="ml-1 size-7" aria-hidden />}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3 bg-[#0f1814] px-4 py-3 text-white">
              <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} className="flex size-9 items-center justify-center rounded-[8px] bg-white/10 hover:bg-white/20">
                {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
              </button>
              <button onClick={() => jump(0)} aria-label="Restart film" className="flex size-9 items-center justify-center rounded-[8px] bg-white/10 hover:bg-white/20"><RotateCcw className="size-4" aria-hidden /></button>
              <span className="type-sm tabular-nums text-white/80">{clock(time)} / {clock(TOTAL)}</span>
              <input
                type="range"
                min={0}
                max={TOTAL}
                step={1}
                value={Math.floor(time)}
                onChange={(e) => jump(Number(e.target.value))}
                aria-label="Film position"
                className="min-w-[120px] flex-1 accent-[#8cc7ae]"
              />
              <span className="flex items-center gap-1 text-[12px] text-white/60"><Volume2 className="size-4" aria-hidden /> {audioOk ? "Narrated" : "Captions"}</span>
            </div>
            <audio ref={audioRef} preload="none" />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              {FILM_CHAPTERS.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => { jump(c.start); setPlaying(true); }}
                  className={cn("rounded-full border px-3 py-1.5 text-[13px] font-semibold", i === chapterIndex ? "border-primary bg-primary text-on-primary" : "border-line bg-surface text-ink-2 hover:text-ink")}
                >
                  {i + 1}. {c.title}
                </button>
              ))}
            </div>
            <div className="card-kj flex-1">
              <p className="type-label text-ink-2">Chapter {chapterIndex + 1} of {FILM_CHAPTERS.length}</p>
              <p className="type-h2 mt-1 text-ink">{chapter.title}</p>
              <p className="type-sm mt-2 text-ink-2">{chapter.caption}</p>
              <button onClick={() => setShowTranscript((s) => !s)} className="mt-3 text-[14px] font-semibold text-primary hover:underline">
                {showTranscript ? "Hide transcript" : "Read the transcript"}
              </button>
              {showTranscript ? (
                <ol className="mt-3 space-y-3 border-t border-line pt-3">
                  {FILM_CHAPTERS.map((c) => (
                    <li key={c.id}>
                      <button onClick={() => { jump(c.start); setPlaying(true); }} className="text-left text-[13px] font-semibold text-ink hover:text-primary">{c.title} · {clock(c.start)}</button>
                      <p className="type-sm text-ink-2">{c.lines.map((l) => l.text).join(" ")}</p>
                    </li>
                  ))}
                </ol>
              ) : null}
            </div>
            <p className="type-sm text-ink-2">Narration recorded with Manus voice. The film is a demonstration; families shown are fictional.</p>
            <Credit />
          </div>
        </div>
      </div>
    </section>
  );
}

function clock(s: number) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
}

function FilmScene({ time }: { time: number }) {
  const chapter = FILM_CHAPTERS.findIndex((c) => time >= c.start && time < c.start + c.duration);
  const idx = chapter < 0 ? 0 : chapter;
  return (
    <svg viewBox="0 0 800 450" className="absolute inset-0 size-full" role="img" aria-label="Illustration of two lit homes connected by a thread">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={idx === 3 ? "#1a1420" : "#1f2b33"} />
          <stop offset="100%" stopColor={idx === 3 ? "#3a2420" : "#5d4b3c"} />
        </linearGradient>
        <radialGradient id="glow">
          <stop offset="0%" stopColor="#F5D98B" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F5D98B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="450" fill="url(#sky)" />
      <circle cx="650" cy="80" r="26" fill="#f3e8c8" opacity="0.75" />
      {[...Array(40)].map((_, i) => (
        <circle key={i} cx={(i * 137) % 800} cy={(i * 53) % 200} r={i % 5 === 0 ? 1.6 : 1} fill="#fff" opacity={0.15 + (i % 3) * 0.12} />
      ))}
      <path d="M0 330 Q 200 300 400 330 T 800 320 V450 H0 Z" fill="#111a16" />
      <g>
        <path d="M90 320 V230 L170 170 L250 230 V320 Z" fill="#232e28" stroke="#3e6b57" strokeWidth="3" />
        <rect x="140" y="250" width="60" height="55" fill="#F5D98B" opacity="0.92" />
        <circle cx="170" cy="277" r="110" fill="url(#glow)" />
        <path d="M70 320 H270" stroke="#3e6b57" strokeWidth="3" />
        <text x="170" y="352" textAnchor="middle" fill="#e7efe9" fontSize="16" fontFamily="Figtree, sans-serif">Hassan · amma</text>
      </g>
      <g opacity={idx >= 1 ? 1 : 0.35}>
        <path d="M520 300 V215 L600 160 L680 215 V300 Z" fill="#232e28" stroke="#8cc7ae" strokeWidth="2" />
        <rect x="570" y="235" width="50" height="45" fill="#8cc7ae" opacity="0.8" />
        <circle cx="595" cy="257" r="90" fill="url(#glow)" />
        <text x="600" y="332" textAnchor="middle" fill="#e7efe9" fontSize="16" fontFamily="Figtree, sans-serif">Dubai · daughter</text>
      </g>
      <path d="M250 270 C 340 200, 450 200, 545 255" fill="none" stroke="#8cc7ae" strokeWidth="2.5" strokeDasharray="6 7" opacity={0.85}>
        <animate attributeName="stroke-dashoffset" from="0" to="-52" dur="2.4s" repeatCount="indefinite" />
      </path>
      {idx >= 1 ? (
        <g opacity="0.9">
          <circle cx="400" cy="232" r="16" fill="#3e6b57" stroke="#8cc7ae" strokeWidth="2" />
          <path d="M393 232 q7 8 14 0" stroke="#F5D98B" strokeWidth="2" fill="none" />
        </g>
      ) : null}
      {idx === 3 ? <path d="M40 440 C 200 380, 600 380, 760 440" stroke="#f47067" strokeWidth="2" fill="none" opacity="0.5" /> : null}
      <text x="400" y="424" textAnchor="middle" fill="#a6aca7" fontSize="12" fontFamily="Figtree, sans-serif">A fictional morning, illustrated</text>
    </svg>
  );
}
