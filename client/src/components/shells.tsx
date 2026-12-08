/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Bell, CalendarDays, ClipboardList, FileText, HandHeart, Home, LayoutDashboard, LifeBuoy, Menu, MessageSquare, Moon, Pill, Settings, ShieldCheck, Stethoscope, Store, Sun, UserRound, Users, X, Info, ExternalLink } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Brand, Button, Credit, LinkButton, WHATSAPP_LINK, WhatsAppButton } from "./kj";
import { useTheme } from "@/contexts/ThemeContext";
import { useFamily } from "@/hooks/useFamily";
import { cn } from "@/lib/utils";

export function useSession() {
  const q = trpc.auth.me.useQuery(undefined, { staleTime: 30_000 });
  return { ...q, user: q.data?.user ?? null, membership: q.data?.membership ?? null, vendor: q.data?.vendor ?? null };
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button onClick={() => toggleTheme?.()} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} className="flex size-10 items-center justify-center rounded-[8px] text-ink-2 hover:bg-surface-2">
      {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}

export function DemoBanner() {
  const [hidden, setHidden] = useState(() => sessionStorage.getItem("kj-demo-banner") === "hidden");
  if (hidden) return null;
  return (
    <div className="flex items-center justify-between gap-3 bg-primary px-4 py-2 text-on-primary">
      <p className="text-[13px] font-semibold">Demo workspace with fictional families. Reset the data any time in Settings.</p>
      <button
        aria-label="Dismiss demo notice"
        className="flex size-8 items-center justify-center rounded-[8px] hover:bg-white/15"
        onClick={() => {
          sessionStorage.setItem("kj-demo-banner", "hidden");
          setHidden(true);
        }}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const q = trpc.auth.me.useQuery();
  void q;
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-label="Notifications" aria-expanded={open} className="relative flex size-10 items-center justify-center rounded-[8px] text-ink-2 hover:bg-surface-2">
        <Bell className="size-5" />
        <span className="absolute right-2 top-2 size-2 rounded-full bg-watch" aria-hidden />
      </button>
      {open ? (
        <div className="absolute right-0 top-12 z-40 w-72 rounded-[14px] border border-line bg-surface p-3 shadow-1">
          <p className="type-label mb-2 text-ink">Notifications</p>
          <p className="type-sm text-ink-2">Alerts and reminders appear here. The bell mirrors what is already in Alerts — nothing is hidden from you.</p>
          <Link href="/app/alerts" onClick={() => setOpen(false)} className="mt-2 inline-block text-[14px] font-semibold text-primary hover:underline">
            Open alerts
          </Link>
        </div>
      ) : null}
    </div>
  );
}

const FAMILY_NAV = [
  { href: "/app", label: "Today", icon: Home },
  { href: "/app/alerts", label: "Alerts", icon: Bell },
  { href: "/app/medicines", label: "Medicines", icon: Pill },
  { href: "/app/needs", label: "Needs", icon: HandHeart },
  { href: "/app/reports", label: "Reports", icon: FileText },
];

export function AppShell({ children, title }: { children: ReactNode; title?: string }) {
  const [loc] = useLocation();
  const [more, setMore] = useState(false);
  const { user } = useSession();
  const { family, seniors, senior: active, setSlug } = useFamily();
  const counts = trpc.family.summaryCounts.useQuery(undefined, { enabled: Boolean(user) });
  const familyName = family?.name ?? "Your family";

  return (
    <div className="min-h-screen bg-bg">
      <DemoBanner />
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[640px] items-center justify-between gap-3 px-4">
          <Link href="/app" aria-label="Kaalaji home"><Brand size={34} subtitle={familyName} /></Link>
          <div className="flex items-center gap-1">
            {seniors.length > 1 && active ? (
              <label className="relative">
                <span className="sr-only">Choose a parent</span>
                <select
                  value={active.slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="h-10 max-w-[150px] appearance-none rounded-[8px] border border-line bg-surface pl-3 pr-7 text-[14px] font-semibold text-ink"
                >
                  {seniors.map((s) => <option key={s.slug} value={s.slug}>{s.preferredName.split(" ")[0]}</option>)}
                </select>
              </label>
            ) : null}
            <ThemeToggle />
            <button onClick={() => setMore(true)} aria-label="More" className="flex size-10 items-center justify-center rounded-[8px] text-ink-2 hover:bg-surface-2">
              <Menu className="size-5" />
            </button>
          </div>
        </div>
        <nav aria-label="Family sections" className="hidden border-t border-line md:block">
          <div className="mx-auto flex max-w-[640px] gap-1 px-2">
            {FAMILY_NAV.map((item) => {
              const isActive = item.href === "/app" ? loc === "/app" : loc.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined} className={cn("border-b-2 px-3 py-2 text-[14px] font-semibold", isActive ? "border-primary text-primary" : "border-transparent text-ink-2 hover:text-ink")}>
                  {item.label}
                </Link>
              );
            })}
            <Link href="/app/messages" className={cn("border-b-2 px-3 py-2 text-[14px] font-semibold", loc.startsWith("/app/messages") ? "border-primary text-primary" : "border-transparent text-ink-2 hover:text-ink")}>Messages</Link>
          </div>
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-[640px] px-4 pb-28 pt-5 md:pb-10">
        {title ? <h1 className="sr-only">{title}</h1> : null}
        {children}
      </main>
      <nav aria-label="Main" className="fixed bottom-0 left-0 right-0 z-30 border-t border-line bg-surface md:hidden">
        <div className="mx-auto flex max-w-[640px] items-stretch justify-between px-2 pb-[env(safe-area-inset-bottom)]">
          {FAMILY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === "/app" ? loc === "/app" : loc.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined} className={cn("flex min-w-[60px] flex-1 flex-col items-center gap-1 py-2 text-[12px] font-semibold", isActive ? "text-primary" : "text-ink-2")}>
                <span className="relative flex size-11 items-center justify-center rounded-[8px]">
                  <Icon className="size-5" aria-hidden />
                  {item.href === "/app/alerts" && (counts.data?.openAlerts ?? 0) > 0 ? <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-urgent" aria-hidden /> : null}
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
      {more ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setMore(false)}>
          <div className="h-full w-[86%] max-w-sm overflow-y-auto bg-surface p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="More">
            <div className="mb-5 flex items-center justify-between">
              <Brand size={34} />
              <button onClick={() => setMore(false)} aria-label="Close menu" className="flex size-10 items-center justify-center rounded-[8px] hover:bg-surface-2"><X className="size-5" /></button>
            </div>
            <p className="type-label text-ink-2">{user?.name} · {user?.platformRole === "family" ? "Family" : user?.platformRole.replace("_", " ")}</p>
            <div className="mt-4 space-y-1">
              {[
                { href: "/app/checkins", label: "Check-in history", icon: CalendarDays },
                { href: "/app/messages", label: "Messages", icon: MessageSquare },
                { href: "/app/family", label: "Family and privacy", icon: Users },
                { href: "/app/settings", label: "Settings", icon: Settings },
                { href: "/app/about", label: "About and credits", icon: Info },
                { href: "/safety", label: "Safety", icon: ShieldCheck },
                { href: "/how-calls-work", label: "How calls work", icon: Stethoscope },
              ].map((i) => {
                const Icon = i.icon;
                return (
                  <Link key={i.href} href={i.href} onClick={() => setMore(false)} className="flex h-12 items-center gap-3 rounded-[8px] px-3 text-[16px] font-medium text-ink hover:bg-surface-2">
                    <Icon className="size-5 text-ink-2" aria-hidden /> {i.label}
                  </Link>
                );
              })}
            </div>
            <div className="mt-6 space-y-3 border-t border-line pt-4">
              <WhatsAppButton size="sm" label="Questions? Chat on WhatsApp" />
              <Credit />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const CONSOLE_NAV = [
  { href: "/console", label: "Queues", icon: LayoutDashboard },
  { href: "/console/families", label: "Families", icon: Users },
  { href: "/console/calls", label: "Calls", icon: Stethoscope },
  { href: "/console/vendors", label: "Vendors", icon: Store },
  { href: "/console/bookings", label: "Bookings", icon: ClipboardList },
  { href: "/console/reports", label: "Reports", icon: FileText },
  { href: "/console/activity", label: "Activity", icon: ShieldCheck },
  { href: "/console/settings", label: "Settings", icon: Settings },
];

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/plans", label: "Plans", icon: ClipboardList },
  { href: "/admin/scripts", label: "Call scripts", icon: Stethoscope },
  { href: "/admin/coordinators", label: "Coordinators", icon: Users },
  { href: "/admin/watermark", label: "Watermark", icon: ShieldCheck },
  { href: "/admin/system", label: "System", icon: Settings },
];

export function ConsoleShell({ children, kind = "console" }: { children: ReactNode; kind?: "console" | "admin" }) {
  const [loc] = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const { user } = useSession();
  const nav = kind === "admin" ? ADMIN_NAV : CONSOLE_NAV;
  const logout = trpc.auth.logout.useMutation({ onSuccess: () => (window.location.href = "/") });
  return (
    <div className="flex min-h-screen bg-bg">
      <a href="#main" className="skip-link">Skip to content</a>
      <aside className={cn("sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 md:flex", collapsed ? "w-[76px]" : "w-64")}>
        <div className="flex h-16 items-center justify-between px-4">
          <Link href={kind === "admin" ? "/admin" : "/console"} aria-label="Kaalaji"><Brand size={32} subtitle={collapsed ? undefined : kind === "admin" ? "Platform admin" : "Care console"} /></Link>
          <button onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="flex size-8 items-center justify-center rounded-[8px] text-ink-2 hover:bg-surface-2"><Menu className="size-4" /></button>
        </div>
        <nav aria-label="Console" className="flex-1 space-y-1 px-2 py-3">
          {nav.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === "/console" || item.href === "/admin" ? loc === item.href : loc.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined} title={collapsed ? item.label : undefined} className={cn("flex h-11 items-center gap-3 rounded-[8px] px-3 text-[15px] font-medium", isActive ? "bg-primary-soft text-primary" : "text-ink-2 hover:bg-surface-2 hover:text-ink")}>
                <Icon className="size-5 shrink-0" aria-hidden />
                {!collapsed ? item.label : <span className="sr-only">{item.label}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-line p-3">
          {collapsed ? (
            <a href="https://www.mydesignnexus.in/" target="_blank" rel="noopener noreferrer" title="Design & developed by mydesignnexus" aria-label="Design & developed by mydesignnexus" className="flex size-10 items-center justify-center rounded-[8px] text-ink-2 hover:bg-surface-2"><ExternalLink className="size-4" /></a>
          ) : (
            <>
              <p className="type-sm mb-2 text-ink-2">{user?.name} · {user?.platformRole.replace("_", " ")}</p>
              <Credit />
            </>
          )}
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <DemoBanner />
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-bg/95 px-4 backdrop-blur md:px-6">
          <div className="flex items-center gap-2 md:hidden">
            <Link href={kind === "admin" ? "/admin" : "/console"} aria-label="Kaalaji"><Brand size={30} /></Link>
          </div>
          <div className="hidden items-center gap-2 md:flex">
            <Link href={kind === "admin" ? "/console/design-system" : "/console/design-system"} className="text-[14px] font-semibold text-ink-2 hover:text-ink">Design system</Link>
            <span aria-hidden className="text-line">·</span>
            <Link href="/console/about" className="text-[14px] font-semibold text-ink-2 hover:text-ink">About</Link>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <NotificationsBell />
            <button onClick={() => logout.mutate()} className="flex h-10 items-center rounded-[8px] px-3 text-[14px] font-semibold text-ink-2 hover:bg-surface-2">Sign out</button>
          </div>
        </header>
        <nav aria-label="Console sections" className="no-scrollbar flex gap-2 overflow-x-auto border-b border-line bg-surface px-4 py-2 md:hidden">
          {nav.map((n) => <Link key={n.href} href={n.href} className={cn("shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold", loc.startsWith(n.href) ? "bg-primary text-on-primary" : "bg-surface-2 text-ink-2")}>{n.label}</Link>)}
        </nav>
        <main id="main" className="mx-auto max-w-[1440px] p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

export function VendorShell({ children }: { children: ReactNode }) {
  const { user, vendor } = useSession();
  const logout = trpc.auth.logout.useMutation({ onSuccess: () => (window.location.href = "/") });
  return (
    <div className="min-h-screen bg-bg">
      <DemoBanner />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <Brand size={32} subtitle={vendor?.name ?? "Vendor portal"} />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <span className="hidden text-[14px] text-ink-2 sm:inline">{user?.name}</span>
            <Button variant="quiet" size="sm" onClick={() => logout.mutate()}>Sign out</Button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-4 py-6">{children}</main>
      <footer className="mx-auto max-w-5xl px-4 pb-8"><Credit /></footer>
    </div>
  );
}

export function PublicShell({ children, current }: { children: ReactNode; current?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-bg">
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="container-kj flex h-16 items-center justify-between gap-4">
          <Link href="/" aria-label="Kaalaji home"><Brand size={34} /></Link>
          <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
            {[{ href: "/how-calls-work", label: "How calls work" }, { href: "/safety", label: "Safety" }, { href: "/guides", label: "Guides" }].map((l) => (
              <Link key={l.href} href={l.href} aria-current={current === l.href ? "page" : undefined} className={cn("text-[15px] font-medium", current === l.href ? "text-primary" : "text-ink-2 hover:text-ink")}>{l.label}</Link>
            ))}
            <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="text-[15px] font-medium text-ink-2 hover:text-ink">WhatsApp +91 8861 241984</a>
            <Link href="/login" className="text-[15px] font-semibold text-primary">Sign in</Link>
            <LinkButton href="/signup" size="sm">Start free</LinkButton>
          </nav>
          <button onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open} className="flex size-11 items-center justify-center rounded-[8px] text-ink-2 md:hidden">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        {open ? (
          <div className="border-t border-line bg-surface p-4 md:hidden">
            <div className="flex flex-col gap-1">
              {[{ href: "/how-calls-work", label: "How calls work" }, { href: "/safety", label: "Safety" }, { href: "/guides", label: "Guides" }, { href: "/login", label: "Sign in" }].map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex h-12 items-center rounded-[8px] px-3 text-[16px] font-medium text-ink hover:bg-surface-2">{l.label}</Link>
              ))}
              <LinkButton href="/signup" className="mt-2">Start free</LinkButton>
            </div>
          </div>
        ) : null}
      </header>
      <main id="main">{children}</main>
    </div>
  );
}

export { Home, LifeBuoy, UserRound };
