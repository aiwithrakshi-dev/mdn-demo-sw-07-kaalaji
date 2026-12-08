/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { forwardRef, useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Link } from "wouter";
import { AlertTriangle, ArrowRight, Check, Info, Loader2, RefreshCw, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Logo ---------- */

export function Logo({ size = 40, lit = true, tone = "default" }: { size?: number; lit?: boolean; tone?: "default" | "light" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" role="img">
      <rect width="64" height="64" rx="14" fill={tone === "light" ? "#FFFFFF" : "var(--primary)"} />
      <path d="M14 32 L32 16 L50 32 V50 H14 Z" fill="none" stroke={tone === "light" ? "var(--primary)" : "var(--on-primary)"} strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="27" y="34" width="10" height="10" rx="1.5" fill={lit ? "#F5D98B" : tone === "light" ? "#DED8CC" : "var(--on-primary)"} opacity={lit ? 1 : 0.45} />
    </svg>
  );
}

export function Brand({ size = 36, lit = true, subtitle }: { size?: number; lit?: boolean; subtitle?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Logo size={size} lit={lit} />
      <span className="leading-tight">
        <span className="block text-[18px] font-bold tracking-tight text-ink">Kaalaji</span>
        {subtitle ? <span className="block text-[12px] text-ink-2">{subtitle}</span> : null}
      </span>
    </span>
  );
}

/* ---------- Buttons ---------- */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "destructive" | "quiet";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading, icon, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[14px] font-semibold transition-colors duration-150",
        "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary focus-visible:outline-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-55",
        size === "sm" && "h-10 px-3 text-[14px]",
        size === "md" && "h-12 px-5 text-[16px]",
        size === "lg" && "h-14 px-6 text-[17px]",
        variant === "primary" && "bg-primary text-on-primary hover:opacity-90 active:opacity-80",
        variant === "secondary" && "border border-line bg-surface text-ink hover:bg-surface-2",
        variant === "ghost" && "text-primary hover:bg-primary-soft",
        variant === "quiet" && "text-ink-2 hover:bg-surface-2 hover:text-ink",
        variant === "destructive" && "bg-urgent text-white hover:opacity-90",
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function LinkButton({
  href,
  children,
  variant = "primary",
  size = "md",
  className,
  icon,
  external,
}: {
  href: string;
  children: ReactNode;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  icon?: ReactNode;
  external?: boolean;
}) {
  const cls = cn(
    "inline-flex items-center justify-center gap-2 rounded-[14px] font-semibold transition-colors",
    size === "sm" && "h-10 px-3 text-[14px]",
    size === "md" && "h-12 px-5 text-[16px]",
    size === "lg" && "h-14 px-6 text-[17px]",
    variant === "primary" && "bg-primary text-on-primary hover:opacity-90",
    variant === "secondary" && "border border-line bg-surface text-ink hover:bg-surface-2",
    variant === "ghost" && "text-primary hover:bg-primary-soft",
    variant === "quiet" && "text-ink-2 hover:bg-surface-2",
    className,
  );
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {icon}
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {icon}
      {children}
    </Link>
  );
}

/* ---------- Surfaces ---------- */

export function Card({ className, children, as: Tag = "div" }: { className?: string; children: ReactNode; as?: "div" | "section" | "article" | "li" }) {
  return <Tag className={cn("rounded-[14px] border border-line bg-surface", className)}>{children}</Tag>;
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow mb-1 text-primary">{eyebrow}</p> : null}
        <h1 className="type-h1 text-ink">{title}</h1>
        {subtitle ? <p className="type-body mt-1 max-w-2xl text-ink-2">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="type-h3 text-ink">{children}</h2>
      {action}
    </div>
  );
}

/* ---------- Status ---------- */

export type Tone = "good" | "watch" | "high" | "urgent" | "info" | "neutral";

export function StatusPill({ tone = "neutral", icon, children, className }: { tone?: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold",
        tone === "good" && "bg-primary-soft text-primary",
        tone === "watch" && "bg-watch-soft text-watch",
        tone === "high" && "bg-high-soft text-high",
        tone === "urgent" && "bg-urgent-soft text-urgent",
        tone === "info" && "bg-info-soft text-info",
        tone === "neutral" && "bg-surface-2 text-ink-2",
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export const LEVEL_TONE: Record<string, Tone> = { urgent: "urgent", high: "high", watch: "watch" };
export const LEVEL_LABEL: Record<string, string> = { urgent: "Urgent", high: "Needs you today", watch: "Watch" };

/* ---------- States ---------- */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[8px] bg-surface-2", className)} aria-hidden />;
}

export function LoadingBlock({ rows = 3, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <div className="space-y-3" role="status" aria-label={label}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-[14px] border border-line bg-surface p-4">
          <Skeleton className="mb-3 h-5 w-1/3" />
          <Skeleton className="mb-2 h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
      <span className="sr-only">{label}…</span>
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-[14px] border border-dashed border-line bg-surface px-6 py-12 text-center">
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">{icon ?? <Info className="size-6" aria-hidden />}</div>
      <p className="type-h3 text-ink">{title}</p>
      <p className="type-sm mx-auto mt-1 max-w-md text-ink-2">{body}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="rounded-[14px] border border-line bg-surface p-6 text-center" role="alert">
      <AlertTriangle className="mx-auto mb-3 size-6 text-high" aria-hidden />
      <p className="type-h3 text-ink">Something didn't load</p>
      <p className="type-sm mt-1 text-ink-2">{message ?? "Check your connection and try again. Nothing was lost."}</p>
      {onRetry ? (
        <Button variant="secondary" className="mt-4" onClick={onRetry} icon={<RefreshCw className="size-4" aria-hidden />}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

/* ---------- Form controls ---------- */

export function Field({ label, htmlFor, hint, error, children, className }: { label: string; htmlFor?: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={htmlFor} className="type-label block text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="flex items-center gap-1.5 text-[14px] text-urgent" role="alert">
          <AlertTriangle className="size-4 shrink-0" aria-hidden /> {error}
        </p>
      ) : hint ? (
        <p className="type-sm text-ink-2">{hint}</p>
      ) : null}
    </div>
  );
}

const controlCls =
  "w-full rounded-[8px] border border-line bg-surface px-4 text-[16px] text-ink placeholder:text-ink-2/70 focus-visible:border-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary focus-visible:outline-offset-1 disabled:bg-surface-2 disabled:text-ink-2";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn(controlCls, "h-12", className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(controlCls, "min-h-28 py-3 leading-7", className)} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...props }, ref) {
  return (
    <select ref={ref} className={cn(controlCls, "h-12 appearance-none bg-[length:16px] bg-[right_16px_center] bg-no-repeat pr-10", className)} {...props}>
      {children}
    </select>
  );
});

export function Switch({ checked, onChange, label, disabled, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors",
        checked ? "border-primary bg-primary" : "border-line bg-surface-2",
        disabled && "opacity-50",
      )}
    >
      <span className={cn("absolute size-6 rounded-full bg-white shadow-sm transition-transform", checked ? "translate-x-7" : "translate-x-1")} />
    </button>
  );
}

/* ---------- Misc ---------- */

export function SafetyNotice({ compact }: { compact?: boolean }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-[8px] bg-surface-2 px-3 py-2 text-[14px] leading-[22px] text-ink-2", compact && "text-[13px]")}>
      <Info className="mt-1 size-4 shrink-0" aria-hidden />
      <span>
        Kaalaji is not an emergency or medical service. In an emergency, call <a className="font-semibold text-ink underline" href="tel:112">112</a> now.
      </span>
    </p>
  );
}

export function SimulatedBanner() {
  return (
    <p className="flex items-center gap-2 rounded-[8px] border border-info/30 bg-info-soft px-3 py-2 text-[13px] font-semibold text-info">
      <Info className="size-4" aria-hidden /> Simulator: no real phone call is made.
    </p>
  );
}

export function Credit({ tone = "default", className }: { tone?: "default" | "light"; className?: string }) {
  return (
    <p className={cn("type-sm", tone === "light" ? "text-white/80" : "text-ink-2", className)}>
      Design &amp; developed by{" "}
      <a href="https://www.mydesignnexus.in/" target="_blank" rel="noopener noreferrer" className={cn("font-semibold underline", tone === "light" ? "text-white" : "text-ink")}>
        mydesignnexus
      </a>{" "}
      — https://www.mydesignnexus.in/
    </p>
  );
}

export const WHATSAPP_LINK = "https://wa.me/918861241984?text=Hi%2C%20I%20would%20like%20to%20know%20more%20about%20Kaalaji";

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5", className)} fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.76 14.15c-.24.68-1.4 1.3-1.94 1.35-.54.05-1.04.24-3.51-.73-2.97-1.17-4.85-4.23-5-4.43-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37s.39 0 .56.01c.18.01.42-.07.66.5.24.58.83 2.03.9 2.18.07.15.12.32.02.52-.1.2-.15.32-.3.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.26 1.64 2.04 1.13 1 2.07 1.31 2.37 1.46.3.15.47.12.65-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.71.81 2 .95.29.15.49.22.56.34.07.12.07.7-.17 1.38z" />
    </svg>
  );
}

export function WhatsAppButton({ label = "Chat on WhatsApp", size = "md" }: { label?: string; size?: ButtonProps["size"] }) {
  return (
    <a
      href={WHATSAPP_LINK}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} — WhatsApp Contact +91 8861 241984`}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[14px] border border-primary/40 bg-primary-soft font-semibold text-primary transition-colors hover:bg-primary hover:text-on-primary",
        size === "sm" && "h-10 px-3 text-[14px]",
        size === "md" && "h-12 px-5 text-[16px]",
      )}
    >
      <WhatsAppIcon />
      {label}
    </a>
  );
}

export function FloatingWhatsApp() {
  return (
    <a
      href={WHATSAPP_LINK}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with mydesignnexus on WhatsApp about Kaalaji — +91 8861 241984"
      className="fixed bottom-5 right-5 z-40 flex size-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-2 hover:opacity-90 md:hidden"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  );
}

export function MoodChip({ mood, words }: { mood: string; words?: string | null }) {
  if (mood === "hidden") return <StatusPill tone="neutral">Chosen not to share</StatusPill>;
  const tone: Tone = mood === "good" ? "good" : mood === "low" ? "neutral" : "watch";
  const label = mood === "good" ? "Mood: Good" : mood === "low" ? "Mood: Low" : mood === "okay" ? "Mood: Okay" : "Mood: Not sure";
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <StatusPill tone={tone} icon={mood === "good" ? <Check className="size-3.5" aria-hidden /> : mood === "low" ? <Info className="size-3.5" aria-hidden /> : undefined}>
        {label}
      </StatusPill>
      {words ? <span className="text-[14px] italic text-ink-2">“{words}”</span> : null}
    </span>
  );
}

export function TimeZonePair({ at, zone, label }: { at: string | Date; zone: string; label?: string }) {
  const d = typeof at === "string" ? new Date(at) : at;
  const ist = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
  const local = new Intl.DateTimeFormat("en-IN", { timeZone: zone, hour: "numeric", minute: "2-digit", hour12: true }).format(d);
  return (
    <span className="type-sm text-ink-2">
      {label ? `${label} ` : ""}
      {ist} IST{zone !== "Asia/Kolkata" ? ` · ${local} your time` : ""}
    </span>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors",
            value === t.id ? "bg-primary text-on-primary" : "bg-surface-2 text-ink-2 hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined ? <span className={cn("rounded-full px-1.5 text-[12px]", value === t.id ? "bg-white/20" : "bg-surface")}>{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.style.opacity = "0";
    el.style.transform = "translateY(10px)";
    const t = setTimeout(() => {
      el.style.transition = "opacity 300ms cubic-bezier(0.33,1,0.68,1), transform 300ms cubic-bezier(0.33,1,0.68,1)";
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";
    }, delay * 1000);
    return () => clearTimeout(t);
  }, [delay]);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, width = "md" }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; width?: "sm" | "md" | "lg" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose} role="presentation">
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "max-h-[92vh] w-full overflow-y-auto rounded-t-[20px] border border-line bg-surface p-6 shadow-2 sm:rounded-[20px]",
          width === "sm" && "sm:max-w-[480px]",
          width === "md" && "sm:max-w-[640px]",
          width === "lg" && "sm:max-w-[800px]",
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="type-h2 text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="flex size-10 items-center justify-center rounded-[8px] text-ink-2 hover:bg-surface-2">
            <X className="size-5" />
          </button>
        </div>
        {children}
        {footer ? <div className="mt-6 flex flex-wrap justify-end gap-3">{footer}</div> : null}
      </div>
    </div>
  );
}

export function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-[15px] font-semibold text-primary hover:underline">
      {children}
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}
