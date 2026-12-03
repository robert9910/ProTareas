import Link from "next/link";
import { ArrowRight, ChevronDown, Star } from "lucide-react";
import type { AdvisorProfileRow, ProposalRow, TaskRow } from "@/lib/dashboard/types";
import { formatMoney, timeAgo } from "@/lib/dashboard/format";

type Group = { task: TaskRow; proposals: (ProposalRow & { profile: AdvisorProfileRow | null; name?: string | null })[] };

// Comparación de propuestas pendientes por solicitud. Elegir y pagar se
// hace en el detalle de la solicitud (flujo existente con comprobante),
// aquí solo se compara y se enlaza.
export function ProposalCompare({ groups }: { groups: Group[] }) {
  return (
    <div className="flex flex-col gap-8">
      {groups.map(({ task, proposals }) => {
        const prices = proposals.map((p) => Number(p.price));
        const min = Math.min(...prices);
        const bestRated = Math.max(...proposals.map((p) => Number(p.profile?.rating_avg ?? 0)));
        return (
          <section key={task.id} aria-label={`Propuestas para ${task.subject}`}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[15px] font-semibold text-night">
                {task.subject}
                <span className="ml-2 font-mono text-[11px] font-normal uppercase tracking-[0.12em] text-night/45">
                  {proposals.length} {proposals.length === 1 ? "propuesta" : "propuestas"}
                  {task.budget ? ` · tu presupuesto ${formatMoney(task.budget)}` : ""}
                </span>
              </p>
              <Link href={`/tasks/${task.id}#propuestas`} className="text-[13px] font-semibold text-brand-dark hover:underline">
                Revisar y elegir
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {proposals.map((p) => {
                const cheapest = proposals.length > 1 && Number(p.price) === min;
                const top = proposals.length > 1 && bestRated > 0 && Number(p.profile?.rating_avg ?? 0) === bestRated;
                return (
                  <article
                    key={p.id}
                    className="group flex flex-col rounded-md border border-night/10 bg-white/70 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-night/25 hover:bg-white hover:shadow-[0_18px_40px_-24px_rgba(11,34,54,0.45)] motion-reduce:hover:translate-y-0"
                  >
                    <p className="font-display text-[2rem] leading-none text-night">{formatMoney(p.price)}</p>
                    <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-night/45">Enviada {timeAgo(p.created_at)}</p>
                    {(cheapest || top) && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {cheapest && <Tag>Más económica</Tag>}
                        {top && <Tag>Mejor calificada</Tag>}
                      </div>
                    )}

                    <div className="mt-4 flex items-center gap-2 text-[13px] text-night/70">
                      <span className="font-semibold text-night">{p.name ?? "Asesor"}</span>
                      {p.profile?.rating_avg ? (
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="size-3.5 fill-status-pending text-status-pending" />
                          {Number(p.profile.rating_avg).toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-night/45">Sin calificaciones aún</span>
                      )}
                    </div>
                    {p.profile?.subjects?.length ? (
                      <ul className="mt-2 flex flex-wrap gap-1">
                        {p.profile.subjects.slice(0, 4).map((s) => (
                          <li key={s} className="rounded-sm bg-stone-soft/70 px-1.5 py-0.5 text-[11.5px] text-night/70">
                            {s}
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {p.message && <p className="mt-3 line-clamp-3 text-[13.5px] leading-relaxed text-night/70">“{p.message}”</p>}

                    {(p.profile?.bio || p.profile?.hourly_rate) && (
                      <details className="group/d mt-3 text-[13px]">
                        <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold text-night/60 hover:text-night">
                          Ver perfil del asesor
                          <ChevronDown className="size-3.5 transition-transform group-open/d:rotate-180" />
                        </summary>
                        <div className="mt-2 space-y-1.5 border-l-2 border-brand/50 pl-3 text-night/65">
                          {p.profile?.bio && <p className="leading-relaxed">{p.profile.bio}</p>}
                          {p.profile?.hourly_rate ? <p>Tarifa de referencia: {formatMoney(p.profile.hourly_rate)} / hora</p> : null}
                        </div>
                      </details>
                    )}

                    <Link
                      href={`/tasks/${task.id}#propuesta-${p.id}`}
                      className="mt-auto flex items-center justify-between border-t border-night/10 pt-3 text-[13px] font-semibold text-night transition-colors group-hover:text-brand-dark"
                      style={{ marginTop: "1rem" }}
                    >
                      Consultar y elegir
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Tag({ children }: { children: string }) {
  return (
    <span className="rounded-sm bg-night px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-paper">
      {children}
    </span>
  );
}
