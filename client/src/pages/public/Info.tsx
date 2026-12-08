/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import type { ReactNode } from "react";
import { Link } from "wouter";
import { AlertTriangle, Check, Clock3, FileText, PhoneCall, ShieldCheck, X } from "lucide-react";
import { PublicShell } from "@/components/shells";
import { Card, Credit, FloatingWhatsApp, LinkButton, SafetyNotice, StatusPill, WHATSAPP_LINK, WhatsAppButton } from "@/components/kj";
import { CallPlayer, LitWindow } from "@/components/care";
import { FILM_CHAPTERS } from "@/components/Film";
import { SiteFooter } from "./Landing";
import { SCRIPT } from "@shared/scripts";

function InfoPage({ current, eyebrow, title, intro, children }: { current: string; eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return (
    <PublicShell current={current}>
      <div className="border-b border-line bg-surface">
        <div className="container-kj py-12 md:py-16">
          <p className="eyebrow text-primary">{eyebrow}</p>
          <h1 className="type-display mt-3 max-w-3xl text-ink">{title}</h1>
          <p className="type-body mt-4 max-w-2xl text-ink-2">{intro}</p>
        </div>
      </div>
      <div className="container-kj py-10 md:py-14">{children}</div>
      <SiteFooter />
      <FloatingWhatsApp />
    </PublicShell>
  );
}

function Section({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-line py-8 first:border-t-0 first:pt-0">
      <h2 className="type-h2 text-ink">{title}</h2>
      <div className="type-body mt-3 space-y-3 text-ink-2">{children}</div>
    </section>
  );
}

export function HowCallsWork() {
  const transcript = SCRIPT.filter((s) => ["greet", "mood", "medicine", "message"].includes(s.id)).flatMap((s) => [
    { role: "kaalaji" as const, step: s.id, text: s.say.en.replace("{name}", "Lakshmi").replace("{medicine}", "BP tablet") },
    { role: "senior" as const, step: s.id, text: s.replies.en[0] },
  ]);
  return (
    <InfoPage
      current="/how-calls-work"
      eyebrow="How calls work"
      title="One script, six questions, a person at the end of it."
      intro="Kaalaji calls at the same time every morning. The script is approved and versioned, so a change in your parent’s answer is easier to notice. Nothing is improvised, and nothing is diagnosed."
    >
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <Section title="Before the first call">
            <p>A coordinator speaks to your parent, explains in their language what will be asked and who will see the answers, and records their consent. The first call repeats that explanation. If consent is not given, no check-in calls happen.</p>
            <p>You tell us the morning window, the language, and two emergency contacts. We do not need medical records, and we ask you not to send them.</p>
          </Section>
          <Section title="The call itself">
            <p>The call follows six steps: a greeting, a consent reminder, mood and sleep, food and water, medicines, and a message for the family. If your parent raises a problem, we listen and escalate; we do not advise on treatment.</p>
            <p>If the phone is not answered, we try once more after ten minutes. Then the alert chain starts, and the coordinator can arrange a neighbour or a visit.</p>
          </Section>
          <Section title="After the call">
            <p>The answers become a short check-in in the family app: mood, sleep, food, doses and the message. Recordings are off by default. The weekly report summarises the pattern rather than repeating every call.</p>
            <p>Red-flag phrases — “chest pain”, “I fell”, “I cannot breathe” — end the script immediately and raise an urgent alert with a clear, approved line.</p>
          </Section>
          <Section title="If something is wrong">
            <p>An urgent alert goes to the first family contact, then the coordinator, then the named emergency contact. Each step records when it was sent and when it was acknowledged. The coordinator calls the parent back, and if needed arranges a visit through a verified vendor.</p>
            <div className="rounded-[14px] border border-urgent/30 bg-urgent-soft p-4 text-ink">
              <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-5 text-urgent" aria-hidden /> If this is an emergency</p>
              <p className="type-sm mt-1">Call 108 (ambulance) or the local emergency number, and your parent’s doctor. Kaalaji is not an emergency service and cannot send an ambulance.</p>
            </div>
          </Section>
        </div>
        <div className="space-y-5">
          <CallPlayer transcript={transcript} title="A short excerpt from the script" />
          <Card className="p-5">
            <p className="type-label text-ink-2">The six steps</p>
            <ol className="mt-3 space-y-2">
              {[
                ["Greeting", "A familiar voice, the same time every day."],
                ["Consent", "What will be shared, in their language."],
                ["Mood and sleep", "Good, low, or not today."],
                ["Food and water", "A gentle reminder, never a lecture."],
                ["Medicines", "Did you take the tablet after breakfast?"],
                ["A message", "Anything they want passed to the family."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[12px] font-bold text-primary">{i + 1}</span>
                  <p className="text-[15px] text-ink"><span className="font-semibold">{t}.</span> <span className="text-ink-2">{d}</span></p>
                </li>
              ))}
            </ol>
          </Card>
          <div className="flex flex-wrap gap-3"><LinkButton href="/phone/lakshmi-rao" icon={<PhoneCall className="size-4" aria-hidden />}>Try the simulator</LinkButton><LinkButton href="/signup" variant="secondary">Start with your family</LinkButton></div>
        </div>
      </div>
    </InfoPage>
  );
}

export function SafetyPage() {
  return (
    <InfoPage
      current="/safety"
      eyebrow="Safety and privacy"
      title="A careful service, clear about what it cannot do."
      intro="Kaalaji is built for reassurance, not for emergencies. This page explains exactly where the line is, so your family can plan around it honestly."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-primary/30 p-5">
          <p className="type-h3 flex items-center gap-2 text-ink"><ShieldCheck className="size-5 text-primary" aria-hidden /> What we do</p>
          <ul className="mt-3 space-y-2">
            {["Call at the agreed time and retry once", "Record consent before the first check-in", "Escalate missed calls and red flags", "Record who acknowledged every alert", "Book only verified vendors, with the price shown"].map((t) => <li key={t} className="type-sm flex gap-2 text-ink"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {t}</li>)}
          </ul>
        </Card>
        <Card className="border-urgent/30 p-5">
          <p className="type-h3 flex items-center gap-2 text-ink"><X className="size-5 text-urgent" aria-hidden /> What we do not do</p>
          <ul className="mt-3 space-y-2">
            {["Give medical advice or change a prescription", "Diagnose, triage or interpret test results", "Send an ambulance or guarantee a response time", "Monitor falls, vital signs or a medical device", "Replace neighbours, family or the treating doctor"].map((t) => <li key={t} className="type-sm flex gap-2 text-ink"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-urgent" aria-hidden /> {t}</li>)}
          </ul>
        </Card>
      </div>
      <div className="mt-6"><SafetyNotice /></div>
      <Section title="Consent is the centre">
        <p>Your parent decides whether calls happen and what is shared. Consent is recorded with the date, the channel and the words used. It can be narrowed at any time — for example, share medicines but not mood. It can be withdrawn entirely, and the next scheduled call is cancelled.</p>
        <p>A pause is treated as a decision, not an obstacle. If your parent asks not to be called for two days, Kaalaji does not call, and the family sees the pause.</p>
      </Section>
      <Section title="Privacy choices, in plain language">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead><tr className="border-b border-line"><th className="py-2 text-[13px] font-semibold text-ink">Choice</th><th className="py-2 text-[13px] font-semibold text-ink">On</th><th className="py-2 text-[13px] font-semibold text-ink">Off</th></tr></thead>
            <tbody>
              {[
                ["Daily calls", "The family sees the check-in", "No calls are placed"],
                ["Mood and sleep", "Mood and words are shown", "Shown as “not shared”"],
                ["Medicines", "Doses and reminders are visible", "Medicine details are hidden"],
                ["Personal messages", "The message reaches the family", "A hidden-message note is shown"],
                ["Recordings", "The family can replay the call", "Only the written summary is kept"],
              ].map(([a, b, c]) => <tr key={a} className="border-b border-line/60"><td className="py-2 pr-3 text-[15px] font-medium text-ink">{a}</td><td className="py-2 pr-3 text-[14px]">{b}</td><td className="py-2 text-[14px]">{c}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="Data and access">
        <p>The family app is limited to invited members. Coordinators see only the families assigned to them. Vendors see the booking, the area and the parent’s first name — not the family’s messages or medical notes. Every sensitive action is written to an audit log.</p>
        <p>In this demonstration, data is stored in the project’s own database. No external analytics or advertising scripts are loaded. The WhatsApp button opens WhatsApp with a prepared message; nothing is sent until you press send there.</p>
      </Section>
      <Section title="If you are worried now">
        <p>Call your parent first. If they do not answer, call a neighbour or the building security. For a medical emergency, call 108 or your local emergency number. For a mental health crisis, call Tele-MANAS on 14416. Kaalaji is not a substitute for any of these.</p>
      </Section>
    </InfoPage>
  );
}

export function GuidesPage() {
  const guides = [
    {
      t: "Preparing for the first call",
      who: "For the family",
      items: [
        "Ask your parent which language they prefer for a phone call, not which language they read.",
        "Agree a morning window when they are usually at home and awake.",
        "Write down the tablet names exactly as the strip says, with the times.",
        "Name two people nearby who can look in if a call is missed.",
      ],
    },
    {
      t: "Talking about the service with your parent",
      who: "For the family",
      items: [
        "Say plainly that it is a daily call, not a nurse and not a spy.",
        "Explain what you will see, and what stays private.",
        "Let them choose the language and the time.",
        "If they say no, accept it and revisit later. Consent cannot be borrowed from the children.",
      ],
    },
    {
      t: "When a call is missed",
      who: "For the coordinator",
      items: [
        "Retry once after ten minutes, then call the neighbour listed by the family.",
        "Acknowledge the alert in the console as soon as you pick it up.",
        "Write what happened in the visit note, in the family’s words where possible.",
        "Resolve the alert only when the parent has been reached or a person has seen them.",
      ],
    },
    {
      t: "Medicines: what we can and cannot say",
      who: "For everyone",
      items: [
        "We can ask whether the tablet was taken, and record the answer.",
        "We can flag two missed critical doses in two days to the family.",
        "We cannot say whether a dose should be doubled, stopped or changed.",
        "Questions about side effects go to the prescribing doctor, not to the call.",
      ],
    },
  ];
  return (
    <InfoPage current="/guides" eyebrow="Family guides" title="Short guides, written for a Sunday afternoon." intro="Practical notes for children living far away and for coordinators on the ground. No jargon, no sales pitch.">
      <div className="grid gap-4 md:grid-cols-2">
        {guides.map((g) => (
          <Card key={g.t} className="p-5">
            <StatusPill tone="neutral">{g.who}</StatusPill>
            <p className="type-h3 mt-3 text-ink">{g.t}</p>
            <ul className="mt-3 space-y-2">
              {g.items.map((i) => <li key={i} className="type-sm flex gap-2 text-ink-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {i}</li>)}
            </ul>
          </Card>
        ))}
      </div>
      <section className="mt-8" aria-labelledby="film-chapters">
        <h2 id="film-chapters" className="type-h2 text-ink">Watch the film, one chapter at a time</h2>
        <p className="type-body mt-2 max-w-2xl text-ink-2">The two-minute product film explains the whole loop. Each chapter below opens the film at that point, so you can watch only the part you need.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FILM_CHAPTERS.map((c, i) => (
            <a key={c.title} href={`/?chapter=${i + 1}#film`} className="group rounded-[14px] border border-line bg-surface p-4 transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <p className="type-label text-ink-2">Chapter {i + 1}</p>
              <p className="type-h3 mt-1 text-ink group-hover:text-primary">{c.title}</p>
              <p className="type-sm mt-1 text-ink-2">{Math.round(c.duration)} s · {c.lines[0]?.text.slice(0, 70)}…</p>
            </a>
          ))}
        </div>
      </section>
      <Card className="mt-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="type-h3 text-ink">Want a guide for your situation?</p>
          <p className="type-sm text-ink-2">Tell us what is worrying you. We will write back with something useful, not a brochure.</p>
        </div>
        <WhatsAppButton label="Ask on WhatsApp" />
      </Card>
    </InfoPage>
  );
}

export function PrivacyPage() {
  return (
    <InfoPage current="" eyebrow="Privacy" title="Privacy promise" intro="This page explains what Kaalaji stores, who can see it, and how a family can change its mind. It is written for a person, not a lawyer.">
      <div className="max-w-3xl">
        <Section title="What we store">
          <p>Account details for family members and coordinators (name, email, time zone, language). For each parent: name, area, phone number, language, call window, emergency contacts, and the consent record. For each call: the answers, the check-in summary and, only if consented, a recording. For medicines: the name, strength, times and dose log.</p>
        </Section>
        <Section title="Who can see it">
          <p>Family members you invite, your named coordinator, and a backup coordinator when the first is unavailable. Vendors see only the booking they are assigned. Platform administrators see operational counts and audit events, not the content of your messages.</p>
        </Section>
        <Section title="Consent and changes">
          <p>Your parent’s consent is recorded before the first check-in. It can be narrowed or withdrawn from the family app or during a call. Withdrawal stops the next call. A pause is honoured without follow-up calls until it ends.</p>
        </Section>
        <Section title="Retention">
          <p>Check-ins and weekly reports are kept for the family to read. Recordings, when enabled, are kept for 30 days. In this demo, all data can be reset from Settings; resetting restores the seeded demonstration families.</p>
        </Section>
        <Section title="Contact">
          <p>Questions about privacy: WhatsApp <a className="font-semibold text-ink underline" href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">+91 8861 241984</a>. Design and development by <a className="font-semibold text-ink underline" href="https://www.mydesignnexus.in/" target="_blank" rel="noopener noreferrer">mydesignnexus</a>.</p>
        </Section>
        <div className="mt-6"><Credit /></div>
      </div>
    </InfoPage>
  );
}

export function TermsPage() {
  return (
    <InfoPage current="" eyebrow="Terms" title="Terms of use" intro="The short version: Kaalaji is a coordination and reminder service. It is not a medical or emergency service, and this deployment is a demonstration.">
      <div className="max-w-3xl">
        <Section title="The service">
          <p>Kaalaji places scheduled check-in calls, records the answers the parent agrees to share, raises alerts, and helps families book local vendors. Calls in this deployment are simulated in the browser; no real telephone calls are placed.</p>
        </Section>
        <Section title="Not medical care">
          <p>Kaalaji does not provide medical advice, diagnosis or treatment, and does not replace a doctor, nurse, ambulance or emergency service. In an emergency, call 108 or your local emergency number.</p>
        </Section>
        <Section title="Family responsibilities">
          <p>Keep medicine details accurate, keep emergency contacts current, and respond to alerts. Only invite people your parent is comfortable sharing with. Do not use the service to monitor someone against their wishes.</p>
        </Section>
        <Section title="Vendors">
          <p>Vendors are independent. Kaalaji verifies documents and shows an indicative price before booking, but does not employ the vendor and does not guarantee clinical outcomes. Report any concern to your coordinator.</p>
        </Section>
        <Section title="Demo and payment">
          <p>This is a demonstration deployment with fictional families. No payment is collected, and no subscription is created. Prices shown are indicative.</p>
        </Section>
        <Section title="Credits">
          <p>Design and development: mydesignnexus, <a className="font-semibold text-ink underline" href="https://www.mydesignnexus.in/" target="_blank" rel="noopener noreferrer">https://www.mydesignnexus.in/</a>. The credit and watermark appear on every public page, the app footer, reports and exports.</p>
        </Section>
      </div>
    </InfoPage>
  );
}

export function CreditsPage() {
  return (
    <InfoPage current="" eyebrow="About" title="Built by mydesignnexus." intro="Kaalaji was designed and developed by mydesignnexus. The product, the writing and the visual language are ours; the families in the demo are fictional.">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-6">
          <div className="flex items-center gap-3"><LitWindow lit /><p className="type-h2 text-ink">Kaalaji <span lang="kn" className="text-ink-2">ಕಾಳಜಿ</span></p></div>
          <p className="type-body mt-4 text-ink-2">“Kaalaji” means care — the kind you show by showing up, every day. The product is a daily check-in call, a written record and a coordinator who follows up, built for parents living alone in Hassan and Mysuru and their children abroad.</p>
          <p className="type-body mt-3 text-ink-2">Design and development by mydesignnexus. Contact on WhatsApp: +91 8861 241984. Website: <a className="font-semibold text-ink underline" href="https://www.mydesignnexus.in/" target="_blank" rel="noopener noreferrer">https://www.mydesignnexus.in/</a>.</p>
          <div className="mt-5 flex flex-wrap gap-3"><WhatsAppButton /><LinkButton href="/console/design-system" variant="secondary">See the design system</LinkButton></div>
        </Card>
        <Card className="p-6">
          <p className="type-label text-ink-2">Watermark</p>
          <div className="mt-3 rounded-[14px] bg-primary p-6 text-on-primary">
            <p className="text-[22px] font-bold">Kaalaji</p>
            <p className="type-sm opacity-80">Design &amp; developed by</p>
            <p className="text-[18px] font-semibold">mydesignnexus</p>
            <p className="type-sm opacity-80">https://www.mydesignnexus.in/</p>
          </div>
          <p className="type-sm mt-3 text-ink-2">The watermark is generated from one constant and appears on the app footer, reports, exports and the phone simulator.</p>
          <div className="mt-4"><Credit /></div>
        </Card>
      </div>
      <p className="type-sm mt-6 text-ink-2">The public product film is on the <Link href="/#film" className="font-semibold text-primary underline">home page</Link>. Internal notes for the team are in the <Link href="/console/design-system" className="font-semibold text-primary underline">design system</Link> and <Link href="/console/about" className="font-semibold text-primary underline">console about</Link> pages.</p>
    </InfoPage>
  );
}

export { Clock3, FileText };
