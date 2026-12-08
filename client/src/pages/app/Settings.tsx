/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useEffect, useState } from "react";
import { Link } from "wouter";
import { LogOut, RotateCcw, ShieldCheck } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AppShell } from "@/components/shells";
import { Button, Card, Credit, Field, Input, LinkButton, PageHeader, Select, StatusPill, Switch, WHATSAPP_LINK } from "@/components/kj";
import { useSession } from "@/components/shells";
import { useTheme } from "@/contexts/ThemeContext";
import { useFamily } from "@/hooks/useFamily";

export default function Settings() {
  const { user } = useSession();
  const { ctx } = useFamily();
  const { theme, toggleTheme } = useTheme();
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [timeZone, setTimeZone] = useState("Asia/Dubai");
  const [language, setLanguage] = useState<"kn" | "hi" | "en">("en");
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setTimeZone(user.timeZone ?? "Asia/Kolkata");
      setLanguage((user.language as "kn" | "hi" | "en") ?? "en");
    }
  }, [user]);

  const save = trpc.family.updateSettings.useMutation({
    onSuccess: async () => { setSaved(true); await utils.auth.me.invalidate(); setTimeout(() => setSaved(false), 2500); },
  });
  const reset = trpc.auth.resetDemo.useMutation({ onSuccess: () => { utils.invalidate(); window.location.href = "/app"; } });
  const logout = trpc.auth.logout.useMutation({ onSuccess: () => (window.location.href = "/") });

  return (
    <AppShell title="Settings">
      <PageHeader eyebrow="Settings" title="Your account" subtitle="These details are yours. Your parent’s language and call window are set per parent, in Family and privacy." />
      <div className="space-y-5">
        <Card className="p-4">
          <p className="type-h3 text-ink">Profile</p>
          <div className="mt-3 space-y-3">
            <Field label="Name" htmlFor="s-name"><Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Email" htmlFor="s-email"><Input id="s-email" value={user?.email ?? ""} readOnly disabled /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Time zone" htmlFor="s-tz" hint="Call times are shown in IST and in your local time.">
                <Select id="s-tz" value={timeZone} onChange={(e) => setTimeZone(e.target.value)}>
                  {["Asia/Kolkata", "Asia/Dubai", "Asia/Riyadh", "Europe/London", "America/New_York", "America/Chicago", "America/Los_Angeles", "Australia/Sydney", "Asia/Singapore"].map((tz) => <option key={tz} value={tz}>{tz}</option>)}
                </Select>
              </Field>
              <Field label="App language" htmlFor="s-lang">
                <Select id="s-lang" value={language} onChange={(e) => setLanguage(e.target.value as typeof language)}><option value="en">English</option><option value="kn">ಕನ್ನಡ</option><option value="hi">हिन्दी</option></Select>
              </Field>
            </div>
            <div className="flex items-center gap-3">
              <Button loading={save.isPending} onClick={() => save.mutate({ name, timeZone, language })}>Save profile</Button>
              {saved ? <StatusPill tone="good">Saved</StatusPill> : null}
            </div>
          </div>
        </Card>

        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="type-h3 text-ink">Appearance</p>
            <p className="type-sm text-ink-2">The evening verandah palette, in light or dark.</p>
          </div>
          <Switch checked={theme === "dark"} onChange={() => toggleTheme?.()} label="Dark theme" />
        </Card>

        <Card className="p-4">
          <p className="type-h3 flex items-center gap-2 text-ink"><ShieldCheck className="size-5 text-primary" aria-hidden /> Privacy and safety</p>
          <p className="type-sm mt-1 text-ink-2">Consent is recorded per parent. You can review the choices and the consent records in Family and privacy.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton href="/app/family" variant="secondary">Family and privacy</LinkButton>
            <LinkButton href="/safety" variant="secondary">Safety commitments</LinkButton>
            <LinkButton href="/privacy" variant="secondary">Privacy promise</LinkButton>
          </div>
        </Card>

        <Card className="border-urgent/30 p-4">
          <p className="type-h3 text-ink">Demo data</p>
          <p className="type-sm mt-1 text-ink-2">This workspace is a demonstration with fictional families. Resetting restores the seeded Rao, Sharma and Gowda families and removes any changes made in the demo.</p>
          {confirmReset ? (
            <div className="mt-3 rounded-[8px] bg-urgent-soft p-3">
              <p className="type-sm font-semibold text-urgent">Reset everything? This cannot be undone.</p>
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="destructive" loading={reset.isPending} onClick={() => reset.mutate()}>Yes, reset the demo</Button>
                <Button size="sm" variant="secondary" onClick={() => setConfirmReset(false)}>Keep my changes</Button>
              </div>
            </div>
          ) : (
            <Button className="mt-3" variant="secondary" onClick={() => setConfirmReset(true)} icon={<RotateCcw className="size-4" aria-hidden />}>Reset demo data</Button>
          )}
        </Card>

        <Card className="p-4">
          <p className="type-h3 text-ink">Session</p>
          <p className="type-sm mt-1 text-ink-2">Signed in as {user?.email} · {user?.platformRole} · {ctx.data?.family.name}</p>
          <Button className="mt-3" variant="secondary" onClick={() => logout.mutate()} icon={<LogOut className="size-4" aria-hidden />}>Sign out</Button>
        </Card>

        <div className="rounded-[14px] border border-line bg-surface p-4">
          <p className="type-sm text-ink-2">Need help? WhatsApp <a className="font-semibold text-primary underline" href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">+91 8861 241984</a>.</p>
          <Credit className="mt-2" />
        </div>
      </div>
    </AppShell>
  );
}

export function About() {
  return (
    <AppShell title="About">
      <PageHeader eyebrow="About" title="Kaalaji, ಕಾಳಜಿ" subtitle="“Care” — the kind you show by showing up, every day." />
      <div className="space-y-4">
        <Card className="p-5">
          <p className="type-body text-ink">Kaalaji is a daily check-in service for parents living alone in Hassan and Mysuru, and for their children living abroad. A familiar voice calls every morning in Kannada, Hindi or English, a short record reaches the family, and a coordinator follows up when something is not right.</p>
          <p className="type-body mt-3 text-ink-2">Kaalaji is not a hospital, a medical device or an emergency service. In an emergency, call 108 or your local emergency number.</p>
        </Card>
        <Card className="p-5">
          <p className="type-label text-ink-2">Design and development</p>
          <p className="type-h2 mt-1 text-ink">mydesignnexus</p>
          <p className="type-body mt-1 text-ink-2">The product, writing, interface and this demo were designed and developed by mydesignnexus.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton href="https://www.mydesignnexus.in/" external variant="secondary">mydesignnexus.in</LinkButton>
            <LinkButton href={WHATSAPP_LINK} external>WhatsApp +91 8861 241984</LinkButton>
          </div>
          <Credit className="mt-4" />
        </Card>
        <Card className="p-5">
          <p className="type-h3 text-ink">Demo notes</p>
          <ul className="mt-2 space-y-1">
            {["Families, calls and vendors are fictional.", "Calls are simulated in the browser; no telephone network is used.", "No payment is collected and no external database is connected.", "The product film and voice narration are part of the demo."].map((t) => <li key={t} className="type-sm text-ink-2">• {t}</li>)}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton href="/console/design-system" variant="secondary">Design system</LinkButton>
            <LinkButton href="/console/about" variant="secondary">Team notes</LinkButton>
            <Link href="/how-calls-work" className="type-sm self-center font-semibold text-primary hover:underline">How calls work</Link>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
