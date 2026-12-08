/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { Link } from "wouter";
import { ArrowRight, BellRing, CalendarCheck, Check, Clock3, FileText, HeartHandshake, Languages, PhoneCall, ShieldCheck, Stethoscope, Users } from "lucide-react";
import { PublicShell } from "@/components/shells";
import { Film } from "@/components/Film";
import { Button, Card, Credit, FloatingWhatsApp, LinkButton, SafetyNotice, StatusPill, WHATSAPP_LINK, WhatsAppButton } from "@/components/kj";
import { CallPlayer, LitWindow } from "@/components/care";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CREDIT } from "@shared/credits";

const SAMPLE = [
  { role: "kaalaji" as const, step: "greet", text: "Hello Lakshmi, this is Kaalaji. How are you feeling today?" },
  { role: "senior" as const, step: "greet", text: "I'm fine, child. I slept a little late." },
  { role: "kaalaji" as const, step: "consent", text: "May I ask a few questions about your morning, and share a short note with Priya?" },
  { role: "senior" as const, step: "consent", text: "Yes, you may." },
  { role: "kaalaji" as const, step: "mood", text: "Did you sleep well?" },
  { role: "senior" as const, step: "mood", text: "Okay, but my knees are a little stiff." },
  { role: "kaalaji" as const, step: "medicine", text: "Did you take your BP tablet after breakfast?" },
  { role: "senior" as const, step: "medicine", text: "Yes, with warm water." },
  { role: "kaalaji" as const, step: "message", text: "Is there anything you would like me to tell Priya?" },
  { role: "senior" as const, step: "message", text: "Tell her not to worry. And ask her to call on Sunday." },
  { role: "kaalaji" as const, step: "close", text: "I'll tell her. Take care, and I'll call again tomorrow morning." },
];

export default function Landing() {
  return (
    <PublicShell current="/">
      <Hero />
      <Film />
      <Story />
      <Sample />
      <HowItWorks />
      <Consent />
      <Coordinators />
      <Safety />
      <Pricing />
      <FAQ />
      <Contact />
      <SiteFooter />
      <FloatingWhatsApp />
    </PublicShell>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,var(--primary-soft),transparent_60%)]" aria-hidden />
      <div className="container-kj grid items-center gap-10 py-12 md:py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="eyebrow inline-flex items-center gap-2 rounded-full border border-primary/30 bg-surface px-3 py-1 text-primary">
            <LitWindow lit size={16} /> Daily care calls · Hassan &amp; Mysuru
          </p>
          <h1 className="type-display mt-5 text-ink">
            Two homes.<br />One thread of care.
          </h1>
          <p className="type-body mt-5 max-w-xl text-ink-2">
            Kaalaji calls your parents every morning, in Kannada, Hindi or English. It listens carefully, writes down what matters, and tells you — so the distance between Dubai and Hassan feels a little smaller.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <LinkButton href="/signup" size="lg" icon={<ArrowRight className="size-4" aria-hidden />}>Start with your family</LinkButton>
            <LinkButton href="/phone/lakshmi-rao" size="lg" variant="secondary" icon={<PhoneCall className="size-4" aria-hidden />}>Try the phone simulator</LinkButton>
          </div>
          <p className="type-sm mt-4 text-ink-2">
            Demo accounts and a full sample family are included. <Link href="/login" className="font-semibold text-primary underline">Sign in to the demo</Link>.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
            {["No app for your parents", "Consent before every call", "A real person follows up"].map((t) => (
              <li key={t} className="type-sm flex items-center gap-1.5 text-ink-2"><Check className="size-4 text-primary" aria-hidden /> {t}</li>
            ))}
          </ul>
        </div>
        <div className="relative mx-auto w-full max-w-md overflow-visible">
          <div className="absolute inset-0 -z-10 scale-105 rounded-[28px] bg-primary-soft/70 blur-2xl" aria-hidden />
          <Card className="p-5 shadow-2">
            <div className="flex items-center justify-between">
              <p className="type-label text-ink-2">This morning · 9:32 am IST</p>
              <StatusPill tone="good">Checked in</StatusPill>
            </div>
            <div className="mt-4 flex items-start gap-4">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-[16px] bg-primary-soft"><LitWindow lit /></div>
              <div>
                <p className="type-today text-ink">Lakshmi is well today</p>
                <p className="type-sm text-ink-2">Hassan · called in Kannada · 4 min 12 s</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                { k: "Mood", v: "Good" },
                { k: "Sleep", v: "Okay" },
                { k: "BP tablet", v: "Taken" },
              ].map((i) => (
                <div key={i.k} className="rounded-[8px] bg-surface-2 px-2 py-3">
                  <p className="text-[12px] font-semibold text-ink-2">{i.k}</p>
                  <p className="text-[16px] font-semibold text-ink">{i.v}</p>
                </div>
              ))}
            </div>
            <blockquote className="type-body mt-4 rounded-[8px] border-l-4 border-primary bg-primary-soft/60 p-3 text-ink">
              “Tell Priya not to worry. Ask her to call on Sunday.”
            </blockquote>
            <div className="mt-4 flex items-center justify-between gap-2">
              <p className="type-sm text-ink-2">Next call · tomorrow, 9:30 am</p>
              <Link href="/app" className="text-[14px] font-semibold text-primary hover:underline">Open family app</Link>
            </div>
          </Card>
          <div className="absolute -bottom-5 -left-3 hidden rounded-[14px] border border-line bg-surface p-3 shadow-1 sm:block">
            <p className="type-sm flex items-center gap-2 text-ink"><Clock3 className="size-4 text-primary" aria-hidden /> Dubai, 8:02 am</p>
            <p className="text-[12px] text-ink-2">Arjun sees it before his first meeting</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Story() {
  return (
    <section className="container-kj py-14 md:py-20">
      <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="eyebrow text-primary">Why Kaalaji exists</p>
          <h2 className="type-h1 mt-2 text-ink">The worry is not the illness. It is the quiet.</h2>
        </div>
        <div className="space-y-4">
          <p className="type-body text-ink">
            Priya lives in Dubai. Her mother Lakshmi lives alone in Hassan, in the house where Priya grew up. They speak on Sundays. On the other six days, Priya works, and Lakshmi keeps the door open for the maid and the neighbour.
          </p>
          <p className="type-body text-ink-2">
            Nothing dramatic happens on most days. That is exactly the problem: no news is not the same as good news. A missed tablet, a bad night, a fall at the bathroom door — these are noticed late, if at all.
          </p>
          <p className="type-body text-ink-2">
            Kaalaji is the daily thread. A call at the same time every morning, a short written record, and a coordinator in Hassan who can send a nurse, a lab technician or a driver when something needs doing. Not a hospital. Not an alarm system. A careful, familiar routine.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <LinkButton href="/how-calls-work" variant="secondary">How a call works</LinkButton>
            <LinkButton href="/guides" variant="quiet">Read the family guide</LinkButton>
          </div>
        </div>
      </div>
    </section>
  );
}

function Sample() {
  return (
    <section className="border-y border-line bg-surface">
      <div className="container-kj grid gap-8 py-14 md:py-20 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="eyebrow text-primary">A sample check-in</p>
          <h2 className="type-h1 mt-2 text-ink">Nine minutes, six questions, one family that knows.</h2>
          <p className="type-body mt-3 text-ink-2">
            Every call follows the same approved script. The same questions in the same order, so a change is easy to notice. Your parent can say “not today”, ask to pause the calls, or simply talk.
          </p>
          <div className="mt-5 space-y-3">
            {[
              { icon: Languages, t: "In their language", d: "Kannada, Hindi or English — chosen by your parent, not by us." },
              { icon: ShieldCheck, t: "Consent first", d: "The first call explains what is shared. Nothing is recorded without a yes." },
              { icon: Stethoscope, t: "No medical advice", d: "We remind, we listen, we escalate. We never diagnose or change a prescription." },
            ].map((i) => {
              const Icon = i.icon;
              return (
                <div key={i.t} className="flex gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-primary-soft text-primary"><Icon className="size-5" aria-hidden /></span>
                  <div>
                    <p className="text-[16px] font-semibold text-ink">{i.t}</p>
                    <p className="type-sm text-ink-2">{i.d}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-6"><LinkButton href="/phone/lakshmi-rao" icon={<PhoneCall className="size-4" aria-hidden />}>Take the call yourself</LinkButton></div>
        </div>
        <CallPlayer transcript={SAMPLE} title="Lakshmi Rao · Hassan · English sample" />
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: Users, t: "Tell us about your parent", d: "Their name, language, area, morning routine and the people to call in an emergency." },
    { icon: PhoneCall, t: "A call every morning", d: "At the agreed time. If nobody answers, we retry and then follow the escalation chain." },
    { icon: FileText, t: "A short, honest record", d: "Mood, sleep, food, medicines and anything they want passed on. Only what they agreed to share." },
    { icon: BellRing, t: "Help when it is needed", d: "A coordinator can book a verified nurse, lab, physio or driver. The price is shown before booking." },
  ];
  return (
    <section className="container-kj py-14 md:py-20">
      <div className="max-w-2xl">
        <p className="eyebrow text-primary">How it works</p>
        <h2 className="type-h1 mt-2 text-ink">Simple for your parents. Clear for you.</h2>
      </div>
      <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => {
          const Icon = s.icon;
          return (
            <li key={s.t} className="card-kj">
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-[10px] bg-primary-soft text-primary"><Icon className="size-5" aria-hidden /></span>
                <span className="type-figure text-line">{i + 1}</span>
              </div>
              <p className="type-h3 mt-4 text-ink">{s.t}</p>
              <p className="type-sm mt-1 text-ink-2">{s.d}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Consent() {
  return (
    <section className="border-y border-line bg-surface">
      <div className="container-kj grid items-center gap-8 py-14 md:py-20 lg:grid-cols-2">
        <div>
          <p className="eyebrow text-primary">Privacy is a promise</p>
          <h2 className="type-h1 mt-2 text-ink">Your parent decides what is shared.</h2>
          <p className="type-body mt-3 text-ink-2">
            Before the first real call, Kaalaji explains in Kannada, Hindi or English what will be asked and who will see the answers. Consent is recorded with the date and the words used. It can be narrowed or withdrawn at any time, and calls stop immediately.
          </p>
          <ul className="mt-5 space-y-2">
            {["Recordings are optional; the transcript can be turned off", "Mood details can stay private while medicines are shared", "A pause is respected without argument", "Data lives in one place, with an audit trail of who saw what"].map((t) => (
              <li key={t} className="type-sm flex gap-2 text-ink"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {t}</li>
            ))}
          </ul>
          <div className="mt-6"><LinkButton href="/safety" variant="secondary">Read our safety and privacy commitments</LinkButton></div>
        </div>
        <Card className="p-5">
          <p className="type-label text-ink-2">Consent record · Lakshmi Rao</p>
          <p className="type-h2 mt-1 text-ink">Given on the phone, 4 November</p>
          <div className="mt-4 space-y-2">
            {[
              ["Daily check-in calls", true],
              ["Share mood and sleep with family", true],
              ["Share medicine status", true],
              ["Share personal messages", true],
              ["Keep a call recording", false],
            ].map(([label, on]) => (
              <div key={String(label)} className="flex items-center justify-between rounded-[8px] bg-surface-2 px-3 py-2">
                <span className="text-[15px] text-ink">{label}</span>
                <StatusPill tone={on ? "good" : "neutral"}>{on ? "Yes" : "No"}</StatusPill>
              </div>
            ))}
          </div>
          <p className="type-sm mt-4 text-ink-2">Evidence: “Yes, you may. Tell Priya if something is wrong.” — recorded on call 118.</p>
        </Card>
      </div>
    </section>
  );
}

function Coordinators() {
  return (
    <section className="container-kj py-14 md:py-20">
      <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="eyebrow text-primary">People, not a chatbot</p>
          <h2 className="type-h1 mt-2 text-ink">A coordinator in Hassan knows your family by name.</h2>
          <p className="type-body mt-3 text-ink-2">
            Meera Nair has spent eleven years coordinating care in Hassan and Mysuru. She speaks Kannada, Hindi and English, knows which lab technician arrives on time, and calls back when a family is worried. Every family has a named coordinator and a backup.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { k: "3", v: "demo families" },
              { k: "96%", v: "calls answered this month" },
              { k: "18 min", v: "median alert acknowledgement" },
            ].map((s) => (
              <div key={s.v} className="card-kj">
                <p className="type-figure text-primary">{s.k}</p>
                <p className="type-sm text-ink-2">{s.v}</p>
              </div>
            ))}
          </div>
        </div>
        <Card className="p-5">
          <div className="flex items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary"><HeartHandshake className="size-7" aria-hidden /></span>
            <div>
              <p className="type-h3 text-ink">Meera Nair</p>
              <p className="type-sm text-ink-2">Care coordinator · Hassan · speaks ಕನ್ನಡ, हिन्दी, English</p>
            </div>
          </div>
          <p className="type-body mt-4 text-ink">“I don’t call to tick a box. I call because Lakshmi-amma will tell me about her knees only if I ask the second time.”</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {[
              { icon: CalendarCheck, t: "Visits after a missed call" },
              { icon: Stethoscope, t: "Books verified nurses and labs" },
              { icon: BellRing, t: "Owns the escalation chain" },
              { icon: Users, t: "Speaks to the whole family" },
            ].map((i) => {
              const Icon = i.icon;
              return <p key={i.t} className="type-sm flex items-center gap-2 text-ink-2"><Icon className="size-4 text-primary" aria-hidden /> {i.t}</p>;
            })}
          </div>
        </Card>
      </div>
    </section>
  );
}

function Safety() {
  return (
    <section className="border-y border-line bg-surface">
      <div className="container-kj py-14 md:py-20">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow text-primary">Honest about limits</p>
            <h2 className="type-h1 mt-2 text-ink">What Kaalaji is — and is not.</h2>
            <p className="type-body mt-3 text-ink-2">We would rather say this plainly than let a family assume more than we can do.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="border-primary/30 p-5">
              <p className="type-h3 text-ink">Kaalaji is</p>
              <ul className="mt-3 space-y-2">
                {["A daily check-in call and a written record", "A reminder for medicines, never a prescription", "A coordinator who follows up and books help", "A private family space with consent at the centre"].map((t) => (
                  <li key={t} className="type-sm flex gap-2 text-ink"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {t}</li>
                ))}
              </ul>
            </Card>
            <Card className="border-urgent/30 p-5">
              <p className="type-h3 text-ink">Kaalaji is not</p>
              <ul className="mt-3 space-y-2">
                {["An ambulance or emergency service", "A doctor, nurse or diagnostic opinion", "A fall detector or a medical device", "A replacement for family, neighbours or the treating doctor"].map((t) => (
                  <li key={t} className="type-sm flex gap-2 text-ink"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-urgent" aria-hidden /> {t}</li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
        <div className="mt-6"><SafetyNotice /></div>
      </div>
    </section>
  );
}

function Pricing() {
  const plans = [
    { name: "Care Essential", price: "₹499", features: ["Daily check-in call", "Medicine reminders", "Weekly report", "WhatsApp support"] },
    { name: "Care Together", price: "₹999", features: ["Everything in Essential", "Alerts that escalate", "Family app for 4 members", "Booking help for nurses and labs"], featured: true },
    { name: "Care Complete", price: "₹1,799", features: ["Everything in Together", "Dedicated coordinator", "Unlimited bookings", "Monthly coordinator call"] },
  ];
  return (
    <section className="container-kj py-14 md:py-20">
      <div className="max-w-2xl">
        <p className="eyebrow text-primary">Plans</p>
        <h2 className="type-h1 mt-2 text-ink">Honest plans. No payment in this demo.</h2>
        <p className="type-body mt-2 text-ink-2">Prices are indicative for a product demonstration. No card is collected and no plan is charged.</p>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {plans.map((p) => (
          <Card key={p.name} className={p.featured ? "border-primary p-6 shadow-1" : "p-6"}>
            {p.featured ? <StatusPill tone="good">Most chosen in the demo</StatusPill> : null}
            <p className="type-h3 mt-3 text-ink">{p.name}</p>
            <p className="mt-2"><span className="type-figure text-ink">{p.price}</span><span className="type-sm text-ink-2"> / month</span></p>
            <ul className="mt-4 space-y-2">
              {p.features.map((f) => <li key={f} className="type-sm flex gap-2 text-ink"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {f}</li>)}
            </ul>
            <LinkButton href="/signup" variant={p.featured ? "primary" : "secondary"} className="mt-5 w-full">Start free</LinkButton>
          </Card>
        ))}
      </div>
    </section>
  );
}

function FAQ() {
  const faqs = [
    ["Do my parents need a smartphone?", "No. The check-in is a normal phone call. The family app is for you and your siblings, not for them."],
    ["What if my parent does not answer?", "We call again after a few minutes. If there is still no answer, the alert chain begins: you, your siblings, the coordinator, then the emergency contact you named."],
    ["Can I listen to the calls?", "Only if your parent consents to recordings. Even then, the transcript and the summary are the default, and the family can turn recordings off."],
    ["Is Kaalaji a medical service?", "No. Kaalaji reminds, listens and escalates. It does not diagnose, prescribe or replace a doctor or an ambulance."],
    ["What happens if my parent says they feel unwell?", "The call ends with a clear, approved line, an urgent alert is raised immediately, and the coordinator follows the escalation chain. We never give medical advice."],
    ["Which languages are supported?", "Kannada, Hindi and English today. Your parent chooses the language once, and it can be changed at any time."],
    ["How do vendor bookings work?", "Your coordinator suggests a verified vendor, shows the price before booking, and records the visit note. There are no hidden commissions in the demo."],
    ["Can we pause the calls?", "Yes. Your parent can ask during a call, or you can pause from the family app. The pause is respected without a follow-up call until it ends."],
  ];
  return (
    <section className="border-y border-line bg-surface">
      <div className="container-kj grid gap-8 py-14 md:py-20 lg:grid-cols-[0.7fr_1.3fr]">
        <div>
          <p className="eyebrow text-primary">Questions families ask</p>
          <h2 className="type-h1 mt-2 text-ink">Before you decide</h2>
          <p className="type-body mt-3 text-ink-2">If something is not answered here, write to us on WhatsApp. A person replies, usually within a working day.</p>
          <div className="mt-5"><WhatsAppButton label="Ask on WhatsApp · +91 8861 241984" /></div>
        </div>
        <Accordion type="single" collapsible className="w-full">
          {faqs.map(([q, a]) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="text-left text-[17px] font-semibold text-ink">{q}</AccordionTrigger>
              <AccordionContent className="type-body text-ink-2">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section className="container-kj py-14 md:py-20">
      <Card className="overflow-hidden p-0">
        <div className="grid lg:grid-cols-[1.2fr_0.8fr]">
          <div className="p-6 md:p-10">
            <p className="eyebrow text-primary">Contact us</p>
            <h2 className="type-h1 mt-2 text-ink">Talk to a person before you sign up.</h2>
            <p className="type-body mt-3 max-w-xl text-ink-2">
              Tell us about your parent — where they live, what language they speak, and what worries you most. We will tell you honestly whether Kaalaji can help.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-primary px-5 font-semibold text-on-primary hover:opacity-90">
                WhatsApp +91 8861 241984
              </a>
              <LinkButton href="tel:+918861241984" variant="secondary">Call +91 8861 241984</LinkButton>
            </div>
            <p className="type-sm mt-4 text-ink-2">Office hours 8 am – 8 pm IST, Monday to Saturday. Demo enquiries only; no emergency calls are answered here.</p>
          </div>
          <div className="flex flex-col justify-between gap-4 bg-primary p-6 text-on-primary md:p-10">
            <div>
              <p className="type-label opacity-80">Built by</p>
              <p className="type-h2 mt-1">mydesignnexus</p>
              <p className="type-sm mt-1 opacity-80">{CREDIT.url}</p>
              <p className="type-sm mt-1 opacity-80">Design &amp; development · Mangaluru</p>
            </div>
            <a href={CREDIT.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[15px] font-semibold underline">Visit mydesignnexus.in <ArrowRight className="size-4" aria-hidden /></a>
          </div>
        </div>
      </Card>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="container-kj grid gap-8 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <LitWindow lit />
            <p className="text-[20px] font-bold text-ink">Kaalaji <span className="text-[16px] font-medium text-ink-2" lang="kn">ಕಾಳಜಿ</span></p>
          </div>
          <p className="type-sm mt-3 max-w-sm text-ink-2">Daily check-in calls and a careful coordinator for parents living alone in Hassan and Mysuru. Not a medical or emergency service.</p>
          <p className="type-sm mt-3 text-ink-2">WhatsApp: <a className="font-semibold text-ink underline" href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">+91 8861 241984</a></p>
        </div>
        <div>
          <p className="type-label text-ink">Product</p>
          <ul className="mt-3 space-y-2">
            {[["/how-calls-work", "How calls work"], ["/safety", "Safety"], ["/guides", "Family guides"], ["/phone/lakshmi-rao", "Phone simulator"]].map(([href, label]) => (
              <li key={href}><Link href={href} className="type-sm text-ink-2 hover:text-ink">{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="type-label text-ink">Sign in</p>
          <ul className="mt-3 space-y-2">
            {[["/login", "Family app"], ["/console", "Coordinator console"], ["/vendor", "Vendor portal"], ["/admin", "Platform admin"]].map(([href, label]) => (
              <li key={href}><Link href={href} className="type-sm text-ink-2 hover:text-ink">{label}</Link></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-kj flex flex-col gap-2 py-5 md:flex-row md:items-center md:justify-between">
          <Credit />
          <p className="type-sm text-ink-2">© {new Date().getFullYear()} Kaalaji demo · <Link href="/privacy" className="hover:text-ink">Privacy</Link> · <Link href="/terms" className="hover:text-ink">Terms</Link> · Watermark: Kaalaji · mydesignnexus</p>
        </div>
      </div>
    </footer>
  );
}
