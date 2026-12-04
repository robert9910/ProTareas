"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, CalendarClock, Paperclip, Search, SlidersHorizontal, X } from "lucide-react";
import { Badge } from "./ui";

export type OpportunityCard = {
  id: string;
  subject: string;
  description: string;
  budget: number | null;
  budgetLabel: string | null;
  dueLabel: string | null;
  daysLeft: number | null;
  publishedAgo: string;
  createdAt: string;
  hasFile: boolean;
  proposedLabel: string | null;
};

type Sort = "recent" | "due" | "budget";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Filtros sobre campos reales de `tasks`: materia (subject), presupuesto,
// fecha límite y texto. No existe columna de categoría ni herramientas.
export function OpportunityBoard({
  items,
  initialQuery = "",
  limit,
  showAllHref,
}: {
  items: OpportunityCard[];
  initialQuery?: string;
  limit?: number;
  showAllHref?: string;
}) {
  const reduce = useReducedMotion();
  const [q, setQ] = useState(initialQuery);
  const [subject, setSubject] = useState<string | null>(null);
  const [withBudget, setWithBudget] = useState(false);
  const [withDue, setWithDue] = useState(false);
  const [hideProposed, setHideProposed] = useState(true);
  const [sort, setSort] = useState<Sort>("recent");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const subjects = useMemo(() => {
    const counts = new Map<string, { label: string; n: number }>();
    for (const i of items) {
      const key = norm(i.subject);
      const cur = counts.get(key);
      counts.set(key, { label: cur?.label ?? i.subject.trim(), n: (cur?.n ?? 0) + 1 });
    }
    return [...counts.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 8);
  }, [items]);

  const filtered = useMemo(() => {
    const nq = norm(q);
    const list = items.filter(
      (i) =>
        (!nq || norm(`${i.subject} ${i.description}`).includes(nq)) &&
        (!subject || norm(i.subject) === subject) &&
        (!withBudget || i.budget) &&
        (!withDue || i.dueLabel) &&
        (!hideProposed || !i.proposedLabel)
    );
    if (sort === "due") list.sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999));
    if (sort === "budget") list.sort((a, b) => (b.budget ?? -1) - (a.budget ?? -1));
    return list;
  }, [items, q, subject, withBudget, withDue, hideProposed, sort]);

  const shown = limit ? filtered.slice(0, limit) : filtered;
  const activeFilters = [subject, withBudget, withDue, !hideProposed].filter(Boolean).length + (q ? 1 : 0);

  const chip = (active: boolean) =>
    `h-8 whitespace-nowrap rounded-full border px-3 text-[12.5px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-dark ${
      active ? "border-night bg-night text-paper" : "border-night/15 bg-white/60 text-night/70 hover:border-night/40"
    }`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Buscar solicitudes</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-night/40" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por materia o descripción"
              className="h-11 w-full rounded-md border border-night/15 bg-white/70 pl-9 pr-3 text-[14px] text-night outline-none placeholder:text-night/40 focus:border-night/40 focus:bg-white"
            />
          </label>
          <button
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
            aria-controls="opp-filters"
            className="flex h-11 items-center gap-2 rounded-md border border-night/15 bg-white/60 px-3.5 text-[13.5px] font-semibold text-night hover:border-night/40 md:hidden"
          >
            <SlidersHorizontal className="size-4" />
            Filtros{activeFilters ? ` (${activeFilters})` : ""}
          </button>
        </div>

        <div id="opp-filters" className={`${filtersOpen ? "flex" : "hidden"} flex-col gap-3 md:flex`}>
          {subjects.length > 1 && (
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Filtrar por materia">
              <button className={chip(!subject)} onClick={() => setSubject(null)} aria-pressed={!subject}>
                Todas las materias
              </button>
              {subjects.map(([key, { label, n }]) => (
                <button key={key} className={chip(subject === key)} onClick={() => setSubject(subject === key ? null : key)} aria-pressed={subject === key}>
                  {label} <span className="ml-1 font-mono text-[10.5px] opacity-60">{n}</span>
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <button className={chip(withBudget)} onClick={() => setWithBudget((v) => !v)} aria-pressed={withBudget}>
              Con presupuesto
            </button>
            <button className={chip(withDue)} onClick={() => setWithDue((v) => !v)} aria-pressed={withDue}>
              Con fecha límite
            </button>
            <button className={chip(!hideProposed)} onClick={() => setHideProposed((v) => !v)} aria-pressed={!hideProposed}>
              Incluir donde ya propuse
            </button>
            <label className="ml-auto flex items-center gap-2 text-[12.5px] text-night/60">
              Ordenar
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="h-8 rounded-md border border-night/15 bg-white/70 px-2 text-[12.5px] text-night"
              >
                <option value="recent">Más recientes</option>
                <option value="due">Fecha límite más próxima</option>
                <option value="budget">Mayor presupuesto</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-night/45" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "solicitud" : "solicitudes"}
        {activeFilters ? " con estos filtros" : filtered.length === 1 ? " abierta" : " abiertas"}
      </p>

      {shown.length === 0 ? (
        <div className="rounded-md border border-dashed border-night/20 px-6 py-10 text-center">
          <p className="font-display text-xl text-night">
            {items.length ? "Ninguna solicitud coincide." : "No hay solicitudes abiertas por ahora."}
          </p>
          <p className="mt-1 text-[14px] text-night/55">
            {items.length
              ? "Prueba con otra materia o quita algún filtro."
              : "Activa los avisos por WhatsApp en tu perfil para enterarte en cuanto se publique una."}
          </p>
          {activeFilters > 0 && (
            <button
              onClick={() => {
                setQ("");
                setSubject(null);
                setWithBudget(false);
                setWithDue(false);
                setHideProposed(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-dark hover:underline"
            >
              <X className="size-3.5" />
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {shown.map((o) => (
              <motion.li
                key={o.id}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25 }}
              >
                <Link
                  href={`/tasks/${o.id}`}
                  className="group flex h-full flex-col rounded-md border border-night/10 bg-white/70 p-5 transition duration-300 hover:border-night/30 hover:bg-white hover:shadow-[0_18px_40px_-26px_rgba(11,34,54,0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[16px] font-semibold leading-snug text-night">{o.subject}</p>
                    {o.budgetLabel ? (
                      <span className="shrink-0 font-display text-[1.6rem] leading-none text-night">{o.budgetLabel}</span>
                    ) : (
                      <span className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.12em] text-night/40">Sin presupuesto</span>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-night/60">{o.description}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-night/50">
                    <Badge tone={o.proposedLabel ? "progress" : "open"}>{o.proposedLabel ? `Propusiste ${o.proposedLabel}` : "Abierta"}</Badge>
                    <span className="font-mono">{o.publishedAgo}</span>
                    {o.dueLabel && (
                      <span className={`flex items-center gap-1 ${o.daysLeft !== null && o.daysLeft <= 2 ? "font-semibold text-[#9a6206]" : ""}`}>
                        <CalendarClock className="size-3.5" />
                        {o.dueLabel}
                      </span>
                    )}
                    {o.hasFile && (
                      <span className="flex items-center gap-1">
                        <Paperclip className="size-3.5" />
                        Archivo
                      </span>
                    )}
                  </div>
                  <span className="mt-auto flex items-center justify-between border-t border-night/10 pt-3 text-[13px] font-semibold text-night" style={{ marginTop: "1rem" }}>
                    {o.proposedLabel ? "Ver mi propuesta" : "Revisar y enviar propuesta"}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      {limit && filtered.length > limit && showAllHref && (
        <Link href={showAllHref} className="self-start text-[13px] font-semibold text-brand-dark hover:underline">
          Ver las {filtered.length} solicitudes →
        </Link>
      )}
    </div>
  );
}
