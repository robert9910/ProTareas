"use client";

import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";

const EASE = [0.16, 1, 0.3, 1] as const;

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};

// Aparición progresiva de los hijos directos marcados con `staggerItem`.
export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? "show" : "hidden"}
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } }}
    >
      {children}
    </motion.div>
  );
}

export function Item({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={staggerItem} className={className}>
      {children}
    </motion.div>
  );
}

export function AuthHeading({ eyebrow, title, text }: { eyebrow: string; title: ReactNode; text: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-dark">{eyebrow}</span>
      <h1 className="font-display text-[2.4rem] leading-[1.02] tracking-[-0.01em] text-night sm:text-[2.8rem]">
        {title}
      </h1>
      <p className="text-[15px] leading-relaxed text-night/60">{text}</p>
    </div>
  );
}

type SubmitProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading: boolean;
  loadingLabel: string;
  children: ReactNode;
};

export function SubmitButton({ loading, loadingLabel, children, disabled, ...rest }: SubmitProps) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      type="submit"
      disabled={disabled || loading}
      aria-busy={loading}
      whileTap={reduce || loading ? undefined : { scale: 0.985 }}
      className="group relative flex h-13 w-full items-center justify-between overflow-hidden bg-night px-5 text-[15px] font-semibold text-paper transition-colors duration-300 hover:bg-night-soft focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
      {...(rest as object)}
    >
      {/* Barrido de color al pasar el cursor */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1 bg-brand transition-all duration-500 ease-out group-hover:w-full group-hover:opacity-15 group-disabled:w-1"
      />
      <span className="relative">{loading ? loadingLabel : children}</span>
      <span className="relative flex size-8 items-center justify-center">
        {loading ? (
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        ) : (
          <ArrowRight
            className="size-5 transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          />
        )}
      </span>
    </motion.button>
  );
}

export function FormNotice({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  const Icon = tone === "error" ? AlertCircle : CheckCircle2;
  return (
    <AnimatePresence initial={false}>
      {children ? (
        <motion.div
          key={String(children)}
          role={tone === "error" ? "alert" : "status"}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.25, ease: EASE }}
          className="overflow-hidden"
        >
          <div
            className={`flex items-start gap-2.5 border-l-2 px-4 py-3 text-sm ${
              tone === "error"
                ? "border-status-rejected bg-status-rejected/[0.06] text-night"
                : "border-status-completed bg-status-completed/[0.08] text-night"
            }`}
          >
            <Icon
              className={`mt-0.5 size-4 shrink-0 ${
                tone === "error" ? "text-status-rejected" : "text-status-completed"
              }`}
              aria-hidden="true"
            />
            <span>{children}</span>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

// Pantalla de confirmación con el sobre/check dibujándose.
export function SuccessState({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const reduce = useReducedMotion();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [reduce]);
  return (
    <div className="flex flex-col gap-6" role="status" aria-live="polite">
      <svg viewBox="0 0 64 64" className="size-16 text-status-completed" aria-hidden="true">
        <motion.circle
          cx="32"
          cy="32"
          r="29"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
        <motion.path
          d="M20 33 L28 41 L45 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.4, delay: 0.5, ease: "easeOut" }}
        />
      </svg>
      <h1 className="font-display text-[2.4rem] leading-[1.02] text-night">{title}</h1>
      <div className="text-[15px] leading-relaxed text-night/65">{children}</div>
      {action}
    </div>
  );
}
