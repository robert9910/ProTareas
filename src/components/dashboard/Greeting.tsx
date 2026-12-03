import type { ReactNode } from "react";

const today = new Intl.DateTimeFormat("es-MX", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "America/Tijuana",
});

export function Greeting({ name, text, children }: { name: string | null; text: string; children?: ReactNode }) {
  return (
    <header className="grid gap-6 pb-8 pt-2 md:grid-cols-[1fr_auto] md:items-end md:gap-10 lg:pb-12">
      <div className="motion-safe:animate-[rise_0.6s_both]">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-night/45">{today.format(new Date())}</p>
        <h2 className="mt-3 font-display text-[2.9rem] leading-[0.95] tracking-[-0.015em] text-night sm:text-[3.6rem] lg:text-[4.2rem]">
          Hola{name ? "," : ""} {name ? <em className="italic text-brand-dark">{name}</em> : <em className="italic text-brand-dark">de nuevo</em>}
        </h2>
        <p className="mt-3 max-w-xl text-[15.5px] leading-relaxed text-night/60">{text}</p>
      </div>
      {children && (
        <div className="flex flex-wrap gap-2.5 motion-safe:animate-[rise_0.6s_0.1s_both]">{children}</div>
      )}
    </header>
  );
}
