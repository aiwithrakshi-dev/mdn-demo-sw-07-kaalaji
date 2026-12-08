/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useState, type ReactNode } from "react";
import { Link, useLocation, useParams } from "wouter";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, KeyRound } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Brand, Button, Card, Credit, Field, Input, LinkButton, SafetyNotice, StatusPill } from "@/components/kj";
import { LitWindow } from "@/components/care";

const DEMO_PASSWORD = "Demo@12345";

export function roleHome(role: string) {
  if (role === "coordinator" || role === "coordinator_lead") return "/console";
  if (role === "vendor") return "/vendor";
  if (role === "admin") return "/admin";
  return "/app";
}

function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-primary p-10 text-on-primary lg:flex lg:flex-col lg:justify-between">
        <div>
          <Link href="/" className="inline-flex items-center gap-2"><span className="rounded-[8px] bg-white/10 p-1"><LitWindow lit size={36} /></span><span className="text-[22px] font-bold">Kaalaji</span></Link>
          <p className="mt-16 max-w-sm text-[34px] font-bold leading-[1.15]">Know they’re okay, every day.</p>
          <p className="mt-4 max-w-sm text-[17px] leading-7 opacity-85">Daily check-in calls in Kannada, Hindi or English, and a coordinator who follows up. For families in Hassan, Mysuru and far away.</p>
        </div>
        <div className="space-y-3">
          {["Consent before every call", "A written record, not a guess", "A named person to call back"].map((t) => (
            <p key={t} className="flex items-center gap-2 text-[15px]"><Check className="size-4" aria-hidden /> {t}</p>
          ))}
          <div className="border-t border-white/20 pt-4"><Credit tone="light" /></div>
          <p className="text-[13px] opacity-75">WhatsApp Contact +91 8861 241984</p>
        </div>
      </aside>
      <main className="flex flex-col justify-center px-4 py-10 sm:px-8">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/" aria-label="Kaalaji home"><Brand /></Link>
            <Link href="/" className="type-sm inline-flex min-h-6 items-center font-semibold text-primary">Back to site</Link>
          </div>
          <h1 className="type-h1 text-ink">{title}</h1>
          <p className="type-body mt-1 text-ink-2">{subtitle}</p>
          <div className="mt-6">{children}</div>
          {footer ? <div className="mt-6">{footer}</div> : null}
          <div className="mt-10 border-t border-line pt-4"><Credit /></div>
        </div>
      </main>
    </div>
  );
}

export function Login() {
  const [, navigate] = useLocation();
  const params = new URLSearchParams(window.location.search);
  const next = params.get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const demo = trpc.auth.demoAccounts.useQuery();
  const utils = trpc.useUtils();
  const login = trpc.auth.login.useMutation({
    onSuccess: async (data) => {
      await utils.invalidate();
      navigate(next || roleHome(data.role));
    },
    onError: (e) => setError(e.message),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    login.mutate({ email, password });
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Family app, coordinator console, vendor portal or platform admin — one door."
      footer={<p className="type-sm text-ink-2">New here? <Link href="/signup" className="font-semibold text-primary underline">Start with your family</Link>. Forgot your password? <Link href="/forgot-password" className="font-semibold text-primary underline">Reset it</Link>.</p>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email" htmlFor="email">
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </Field>
        <Field label="Password" htmlFor="password">
          <div className="relative">
            <Input id="password" type={show ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-12" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1 top-1 flex size-10 items-center justify-center rounded-[8px] text-ink-2 hover:bg-surface-2">
              {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
          </div>
        </Field>
        {error ? <p role="alert" className="rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] font-medium text-urgent">{error}</p> : null}
        <Button type="submit" size="lg" className="w-full" loading={login.isPending}>Sign in</Button>
      </form>
      <div className="mt-6 rounded-[14px] border border-line bg-surface p-3">
        <p className="type-label text-ink">Demo accounts · password Demo@12345</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(demo.data ?? []).map((a) => (
            <button
              key={a.email}
              type="button"
              onClick={() => { setEmail(a.email); setPassword(DEMO_PASSWORD); setError(null); }}
              className="rounded-full border border-line bg-bg px-3 py-1.5 text-left text-[13px] hover:border-primary"
            >
              <span className="block font-semibold text-ink">{a.label}</span>
              <span className="block text-ink-2">{a.detail}</span>
            </button>
          ))}
        </div>
        <p className="type-sm mt-2 text-ink-2">Pick a chip to fill the form, then press Sign in. The same password works for every demo account.</p>
      </div>
    </AuthLayout>
  );
}

export function Signup() {
  const [, navigate] = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", familyName: "" });
  const [error, setError] = useState<string | null>(null);
  const utils = trpc.useUtils();
  const signup = trpc.auth.signup.useMutation({
    onSuccess: async () => {
      await utils.invalidate();
      navigate("/app");
    },
    onError: (e) => setError(e.message),
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirm) return setError("The two passwords do not match.");
    signup.mutate({ name: form.name, email: form.email, password: form.password, familyName: form.familyName });
  };
  return (
    <AuthLayout title="Start with your family" subtitle="Two minutes now. The first call can be tomorrow morning." footer={<p className="type-sm text-ink-2">Already have an account? <Link href="/login" className="font-semibold text-primary underline">Sign in</Link>.</p>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Your name" htmlFor="name"><Input id="name" required value={form.name} onChange={set("name")} placeholder="Priya Rao" /></Field>
        <Field label="Email" htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} placeholder="you@example.com" /></Field>
        <Field label="Family name" htmlFor="family" hint="This is the name you will see in the app, for example “Rao family”."><Input id="family" required value={form.familyName} onChange={set("familyName")} placeholder="Rao family" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" htmlFor="password" hint="At least 8 characters."><Input id="password" type="password" autoComplete="new-password" required value={form.password} onChange={set("password")} /></Field>
          <Field label="Confirm password" htmlFor="confirm"><Input id="confirm" type="password" autoComplete="new-password" required value={form.confirm} onChange={set("confirm")} /></Field>
        </div>
        {error ? <p role="alert" className="rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] font-medium text-urgent">{error}</p> : null}
        <Button type="submit" size="lg" className="w-full" loading={signup.isPending}>Create my family account</Button>
        <p className="type-sm text-ink-2">By continuing you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy promise</Link>. No payment is taken in this demo.</p>
      </form>
    </AuthLayout>
  );
}

export function Forgot() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const forgot = trpc.auth.forgot.useMutation({ onSuccess: (data) => setSent(data.demoLink ?? "sent") });
  return (
    <AuthLayout title="Reset your password" subtitle="We will create a single-use reset link for your account." footer={<p className="type-sm text-ink-2"><Link href="/login" className="font-semibold text-primary underline">Back to sign in</Link></p>}>
      {sent ? (
        <Card className="p-4">
          <StatusPill tone="good">Reset link ready</StatusPill>
          <p className="type-body mt-3 text-ink">In this demo, no email is sent. Use the link below — it works once and expires in 30 minutes.</p>
          {sent !== "sent" ? <LinkButton href={sent} className="mt-3 w-full" icon={<ArrowRight className="size-4" aria-hidden />}>Open the reset page</LinkButton> : <p className="type-sm mt-3 text-ink-2">If this email is registered, a link has been created.</p>}
        </Card>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); forgot.mutate({ email }); }} className="space-y-4">
          <Field label="Email" htmlFor="email"><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
          {forgot.error ? <p role="alert" className="rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{forgot.error.message}</p> : null}
          <Button type="submit" size="lg" className="w-full" loading={forgot.isPending} icon={<KeyRound className="size-4" aria-hidden />}>Create a reset link</Button>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPassword() {
  const { token } = useParams<{ token: string }>();
  const [, navigate] = useLocation();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const reset = trpc.auth.reset.useMutation({
    onSuccess: () => navigate("/login"),
    onError: (e) => setError(e.message),
  });
  return (
    <AuthLayout title="Choose a new password" subtitle="The link works once. After this, sign in with the new password.">
      <form onSubmit={(e) => { e.preventDefault(); setError(null); if (password !== confirm) return setError("The two passwords do not match."); reset.mutate({ token: token ?? "", password }); }} className="space-y-4">
        <Field label="New password" htmlFor="password" hint="At least 8 characters."><Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <Field label="Confirm new password" htmlFor="confirm"><Input id="confirm" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        {error ? <p role="alert" className="rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{error}</p> : null}
        <Button type="submit" size="lg" className="w-full" loading={reset.isPending}>Save the new password</Button>
      </form>
    </AuthLayout>
  );
}

export function Invite() {
  const { token } = useParams<{ token: string }>();
  const [, navigate] = useLocation();
  const info = trpc.auth.inviteInfo.useQuery({ token: token ?? "" });
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const utils = trpc.useUtils();
  const accept = trpc.auth.acceptInvite.useMutation({
    onSuccess: async () => { await utils.invalidate(); navigate("/app"); },
    onError: (e) => setError(e.message),
  });

  if (info.isLoading) return <AuthLayout title="Family invitation" subtitle="Checking the link…"><p className="type-body text-ink-2">One moment.</p></AuthLayout>;
  if (!info.data) {
    return (
      <AuthLayout title="This invitation is not valid" subtitle="It may have expired, or it may already have been used." footer={<LinkButton href="/login">Go to sign in</LinkButton>}>
        <p className="type-body text-ink-2">Ask your family admin to send a fresh invitation from Family and privacy.</p>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title={`Join ${info.data.familyName}`} subtitle={`${info.data.email} was invited to the family app. Choose a name and password to join.`}>
      <form onSubmit={(e) => { e.preventDefault(); setError(null); accept.mutate({ token: token ?? "", name, password }); }} className="space-y-4">
        <Field label="Your name" htmlFor="name"><Input id="name" required value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Choose a password" htmlFor="password" hint="At least 8 characters."><Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {error ? <p role="alert" className="rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{error}</p> : null}
        <Button type="submit" size="lg" className="w-full" loading={accept.isPending}>Join the family</Button>
      </form>
    </AuthLayout>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 text-center">
      <LitWindow lit />
      <p className="eyebrow mt-6 text-primary">404</p>
      <h1 className="type-h1 mt-2 text-ink">This page has gone quiet.</h1>
      <p className="type-body mt-2 max-w-md text-ink-2">The link may be old, or the page may have moved. Try the family app or the home page.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <LinkButton href="/" icon={<ArrowLeft className="size-4" aria-hidden />}>Back to the home page</LinkButton>
        <LinkButton href="/app" variant="secondary">Family app</LinkButton>
      </div>
      <div className="mt-10"><SafetyNotice compact /></div>
      <div className="mt-6"><Credit /></div>
    </div>
  );
}
