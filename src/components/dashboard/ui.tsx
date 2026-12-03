import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Tone } from "@/lib/dashboard/types";

export const TONE: Record<Tone, { badge: string; dot: string; bar: string }> = {
  open: { badge: "bg-brand/12 text-brand-dark", dot: "bg-brand", bar: "bg-brand" },
  pending: { badge: "bg-status-pending/12 text-[#9a6206]", dot: "bg-status-pending", bar: "bg-status-pending" },
  progress: { badge: "bg-night/[0.08] text-night", dot: "bg-night", bar: "bg-night" },
  done: { badge: "bg-status-completed/12 text-[#15803d]", dot: "bg-status-completed", bar: "bg-status-completed" },
  alert: { badge: "bg-status-rejected/10 text-[#b91c1c]", dot: "bg-status-rejected", bar: "bg-status-rejected" },
  muted: { badge: "bg-stone-soft/80 text-night/65", dot: "bg-night/30", bar: "bg-night/30" },
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-semibold ${TONE[tone].badge}`}>
      <span className={`size-1.5 rounded-full ${TONE[tone].dot}`} aria-hidden="true" />
      {children}
    </span>
  );
}

export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-[1240px] px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-10">{children}</div>;
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`font-mono text-[11px] uppercase tracking-[0.2em] text-night/45 ${className}`}>{children}</p>;
}

export function SectionHead({
  id,
  eyebrow,
  title,
  action,
}: {
  id?: string;
  eyebrow?: string;
  title: ReactNode;
  action?: { href: string; label: string };
}) {
  return (
    <div id={id} className="flex scroll-mt-24 items-end justify-between gap-4 border-b border-night/10 pb-3">
      <div className="min-w-0">
        {eyebrow && <Eyebrow className="mb-1.5">{eyebrow}</Eyebrow>}
        <h2 className="font-display text-[1.75rem] leading-none tracking-[-0.01em] text-night sm:text-[2rem]">{title}</h2>
      </div>
      {action && (
        <Link
          href={action.href}
          className="group flex shrink-0 items-center gap-1 rounded text-[13px] font-semibold text-night/60 transition hover:text-night focus-visible:outline-2 focus-visible:outline-brand-dark"
        >
          {action.label}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  href,
  emphasis,
}: {
  label: string;
  value: number;
  hint?: string;
  href?: string;
  emphasis?: boolean;
}) {
  const body = (
    <>
      <span className={`font-mono text-[10.5px] uppercase tracking-[0.18em] ${emphasis ? "text-paper/55" : "text-night/45"}`}>
        {label}
      </span>
      <span className="mt-auto flex items-end justify-between gap-2 pt-6">
        <span className={`font-display text-[3.2rem] leading-[0.8] tabular-nums ${emphasis ? "text-paper" : "text-night"}`}>
          {value}
        </span>
        {href && (
          <ArrowUpRight
            className={`size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${emphasis ? "text-brand" : "text-night/30 group-hover:text-night"}`}
          />
        )}
      </span>
      {/* La línea de apoyo siempre ocupa espacio: los números quedan alineados. */}
      <span className={`mt-2 min-h-[2lh] text-[12.5px] leading-snug ${emphasis ? "text-paper/55" : "text-night/50"}`}>{hint ?? "\u00a0"}</span>
    </>
  );
  const cls = `group relative flex min-h-[148px] flex-col overflow-hidden rounded-md p-5 transition duration-300 ${
    emphasis
      ? "bg-night text-paper"
      : "border border-night/10 bg-white/60 hover:border-night/25 hover:bg-white"
  }`;
  return href ? (
    <Link href={href} className={`${cls} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function EmptyState({
  title,
  text,
  action,
  mark = "∅",
  compact,
}: {
  title: string;
  text: string;
  action?: { href: string; label: string };
  mark?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-md border border-dashed border-night/20 bg-[repeating-linear-gradient(135deg,transparent_0_11px,rgba(11,34,54,0.025)_11px_12px)] ${
        compact ? "px-5 py-8" : "px-6 py-14 sm:px-10"
      }`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-6 select-none font-display text-[9rem] italic leading-none text-night/[0.05]">
        {mark}
      </span>
      <div className="relative max-w-md">
        <p className={`font-display leading-tight text-night ${compact ? "text-xl" : "text-[1.9rem]"}`}>{title}</p>
        <p className="mt-2 text-[14.5px] leading-relaxed text-night/60">{text}</p>
        {action && (
          <Link href={action.href} className={`${btnDark} mt-6`}>
            {action.label}
            <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
    </div>
  );
}

export const btnDark =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md bg-night px-5 text-[14px] font-semibold text-paper transition hover:bg-night-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark active:scale-[0.98]";

export const btnGhost =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md border border-night/15 bg-white/50 px-5 text-[14px] font-semibold text-night transition hover:border-night/40 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark active:scale-[0.98]";

/** Pasos del flujo; `step` = último paso alcanzado. */
export function Steps({ steps, step, tone }: { steps: string[]; step: number; tone: Tone }) {
  return (
    <div className="flex items-center gap-1" aria-label={`Etapa ${step + 1} de ${steps.length}: ${steps[step]}`}>
      {steps.map((s, i) => (
        <span
          key={s}
          title={s}
          className={`h-1 flex-1 rounded-full ${i <= step ? TONE[tone === "muted" ? "progress" : tone].bar : "bg-night/10"} ${i <= step && tone === "muted" ? "opacity-40" : ""}`}
        />
      ))}
    </div>
  );
}
