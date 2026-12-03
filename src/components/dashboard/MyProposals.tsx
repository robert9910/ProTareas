"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Tone } from "@/lib/dashboard/types";
import { Badge } from "./ui";

export type ProposalItem = {
  id: string;
  taskId: string;
  subject: string;
  priceLabel: string;
  sentLabel: string;
  outcomeKey: "waiting" | "paying" | "won" | "delivered" | "lost" | "closed";
  outcomeLabel: string;
  outcomeDetail: string;
  tone: Tone;
};

const TABS: { key: string; label: string; match: ProposalItem["outcomeKey"][] }[] = [
  { key: "all", label: "Enviadas", match: [] },
  { key: "waiting", label: "Pendientes de respuesta", match: ["waiting", "paying"] },
  { key: "won", label: "Aceptadas", match: ["won", "delivered"] },
  { key: "lost", label: "Rechazadas", match: ["lost"] },
  { key: "closed", label: "Canceladas", match: ["closed"] },
];

// Estados reales de proposals: pending / accepted / rejected. No existe
// "retirada"; "Canceladas" = la solicitud del estudiante se canceló.
export function MyProposals({ items, limit }: { items: ProposalItem[]; limit?: number }) {
  const [tab, setTab] = useState("all");
  const counts = Object.fromEntries(
    TABS.map((t) => [t.key, t.match.length ? items.filter((i) => t.match.includes(i.outcomeKey)).length : items.length])
  );
  const current = TABS.find((t) => t.key === tab)!;
  const list = current.match.length ? items.filter((i) => current.match.includes(i.outcomeKey)) : items;
  const shown = limit ? list.slice(0, limit) : list;

  return (
    <div>
      <div role="tablist" aria-label="Filtrar propuestas" className="-mx-1 mt-4 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
        {TABS.filter((t) => t.key === "all" || counts[t.key] > 0).map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`relative h-9 whitespace-nowrap px-3 text-[13px] font-medium transition ${
              tab === t.key ? "text-night" : "text-night/50 hover:text-night"
            }`}
          >
            {t.label}
            <span className="ml-1.5 font-mono text-[11px] opacity-60">{counts[t.key]}</span>
            {tab === t.key && <span className="absolute inset-x-3 -bottom-px h-0.5 bg-night" />}
          </button>
        ))}
      </div>

      <ul role="tabpanel" className="mt-1 divide-y divide-night/10 border-y border-night/10">
        {shown.map((p) => (
          <li key={p.id}>
            <Link href={`/tasks/${p.taskId}`} className="group flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-2 sm:hover:bg-white/60">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-night">{p.subject}</p>
                <p className="mt-0.5 text-[13px] text-night/55">{p.outcomeDetail}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-display text-[1.4rem] leading-none text-night">{p.priceLabel}</span>
                <span className="w-20 font-mono text-[10.5px] uppercase tracking-[0.1em] text-night/45">{p.sentLabel}</span>
                <Badge tone={p.tone}>{p.outcomeLabel}</Badge>
                <ArrowRight className="hidden size-4 text-night/30 transition group-hover:translate-x-0.5 group-hover:text-night sm:block" />
              </div>
            </Link>
          </li>
        ))}
        {!shown.length && <li className="py-6 text-[14px] text-night/50">No hay propuestas en este estado.</li>}
      </ul>
      {limit && list.length > limit && (
        <p className="mt-2 text-[12.5px] text-night/45">
          Mostrando {limit} de {list.length}.
        </p>
      )}
    </div>
  );
}
