import Link from "next/link";
import { advisorNet, COMMISSION_LABEL } from "@/lib/fees";
import { ArrowRight, Check, Circle, Star, Upload } from "lucide-react";
import type { AdvisorProject } from "@/lib/dashboard/advisor";
import type { AdvisorProfileRow } from "@/lib/dashboard/types";
import { dueLabel, formatDate, formatDueDate, formatMoney } from "@/lib/dashboard/format";
import { Badge } from "./ui";

export function projectState(p: AdvisorProject) {
  if (p.status === "completed")
    return p.review
      ? { label: `Calificado ${p.review.rating}/5`, tone: "done" as const, next: "Proyecto cerrado" }
      : { label: "Aprobado", tone: "done" as const, next: "El estudiante aprobó la entrega; falta su calificación" };
  const d = p.latestDeliverable;
  if (d?.status === "submitted") return { label: "En revisión", tone: "pending" as const, next: `El estudiante está revisando la versión ${d.version}` };
  if (d?.status === "changes_requested") return { label: "Cambios solicitados", tone: "alert" as const, next: "Revisa los comentarios y sube una nueva versión" };
  if (p.daysLeft !== null && p.daysLeft < 0) return { label: "Vencido", tone: "alert" as const, next: "La fecha límite ya pasó: entrega o escribe al estudiante" };
  if (p.daysLeft !== null && p.daysLeft <= 3) return { label: "Por vencer", tone: "pending" as const, next: "Prepara la entrega" };
  return { label: "En desarrollo", tone: "progress" as const, next: "Trabaja y mantén al estudiante al tanto" };
}

/** Pago del negocio al asesor por este proyecto (registrado por el admin). */
export function payoutLabel(p: AdvisorProject) {
  if (p.payment?.payout_at) return `Te pagamos ${formatMoney(p.payment.payout_amount ?? p.price)} el ${formatDate(p.payment.payout_at)}`;
  if (p.status === "completed") return `Pago a ti pendiente: ${formatMoney(advisorNet(p.price))} (precio menos ${COMMISSION_LABEL} de comisión)`;
  if (p.status === "assigned") return `Recibirás ${formatMoney(advisorNet(p.price))} al aprobarse la entrega`;
  return null;
}

/** Lista de proyectos comprometidos del asesor (tareas con propuesta aceptada). */
export function AdvisorProjectList({ projects, withActions }: { projects: AdvisorProject[]; withActions?: boolean }) {
  // withActions: muestra el atajo para subir la entrega.
  return (
    <ul className="divide-y divide-night/10 border-y border-night/10">
      {projects.map((p, i) => {
        const st = projectState(p);
        return (
          <li key={p.id} className="motion-safe:animate-[rise_0.5s_both]" style={{ animationDelay: `${i * 50}ms` }}>
            <div className="grid gap-x-8 gap-y-3 py-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center md:px-2">
              <div className="min-w-0">
                <Link href={`/tasks/${p.id}`} className="text-[16px] font-semibold text-night hover:underline hover:decoration-night/30 hover:underline-offset-4">
                  {p.subject}
                </Link>
                <p className="mt-0.5 line-clamp-1 text-[13.5px] text-night/55">{p.description}</p>
                <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.08em] text-night/45">
                  {p.studentName && <span className="normal-case tracking-normal text-night/60">{p.studentName}</span>}
                  <span>Propuesta del {formatDate(p.proposalDate)}</span>
                  <span>Límite {formatDueDate(p.due_date) ?? "sin fecha"}</span>
                  <span>Acordado {formatMoney(p.price)}</span>
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={st.tone}>{st.label}</Badge>
                  {p.status === "assigned" && p.due_date && <span className="text-[12.5px] text-night/55">{dueLabel(p.due_date)}</span>}
                </div>
                <p className="text-[13px] text-night/60">{st.next}</p>
                {payoutLabel(p) && (
                  <p className={`text-[12.5px] ${p.payment?.payout_at ? "text-[#15803d]" : "text-night/50"}`}>{payoutLabel(p)}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {withActions && p.status === "assigned" && p.latestDeliverable?.status !== "submitted" && (
                  <Link
                    href={`/tasks/${p.id}#entregas`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-night px-3 text-[13px] font-semibold text-paper transition hover:bg-night-soft"
                  >
                    <Upload className="size-3.5" />
                    {p.latestDeliverable ? "Subir nueva versión" : "Subir entrega"}
                  </Link>
                )}
                <Link
                  href={`/tasks/${p.id}#mensajes`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-night/15 px-3 text-[13px] font-semibold text-night transition hover:border-night/40 hover:bg-white"
                >
                  Espacio de trabajo
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Seguimiento de entregas agrupado por urgencia. */
export function DeliveryTracker({ projects }: { projects: AdvisorProject[] }) {
  const assigned = projects.filter((p) => p.status === "assigned");
  const inReview = assigned.filter((p) => p.latestDeliverable?.status === "submitted");
  const changes = assigned.filter((p) => p.latestDeliverable?.status === "changes_requested");
  const active = assigned.filter((p) => !p.latestDeliverable || p.latestDeliverable.status === "approved");
  const groups = [
    { key: "changes", title: "Cambios solicitados", items: changes, tone: "text-[#b91c1c]" },
    { key: "overdue", title: "Vencidos", items: active.filter((p) => p.daysLeft !== null && p.daysLeft < 0), tone: "text-[#b91c1c]" },
    { key: "soon", title: "Próximos a vencer", items: active.filter((p) => p.daysLeft !== null && p.daysLeft >= 0 && p.daysLeft <= 3), tone: "text-[#9a6206]" },
    { key: "pending", title: "Entregas pendientes", items: active.filter((p) => p.daysLeft === null || p.daysLeft > 3), tone: "text-night" },
    { key: "sent", title: "En revisión del estudiante", items: inReview, tone: "text-night/70" },
    { key: "done", title: "Completados", items: projects.filter((p) => p.status === "completed"), tone: "text-[#15803d]" },
  ];

  if (!projects.length) {
    return <p className="py-5 text-[14px] text-night/50">Cuando un estudiante acepte tu propuesta y se verifique su pago, aquí verás tus entregas.</p>;
  }

  return (
    <div className="flex flex-col">
      {groups.map((g) => (
        <details key={g.key} open={g.items.length > 0 && g.key !== "done"} className="group border-b border-night/10 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <span className={`text-[14px] font-semibold ${g.items.length ? g.tone : "text-night/35"}`}>{g.title}</span>
            <span className="font-display text-[1.6rem] leading-none text-night">{g.items.length}</span>
          </summary>
          {g.items.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1">
              {g.items.slice(0, 4).map((p) => (
                <li key={p.id}>
                  <Link href={`/tasks/${p.id}`} className="flex items-center justify-between gap-3 rounded px-1 py-1.5 text-[13px] text-night/70 hover:bg-white/70 hover:text-night">
                    <span className="truncate">{p.subject}</span>
                    <span className="shrink-0 font-mono text-[10.5px] text-night/45">
                      {p.status === "assigned" ? dueLabel(p.due_date) ?? "Sin fecha" : formatMoney(p.price)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </details>
      ))}
      <p className="mt-3 text-[12px] leading-relaxed text-night/45">
        Sube tu trabajo en la sección Entregas de cada proyecto. El estudiante lo aprueba o te pide cambios; al aprobarlo, el proyecto se cierra.
      </p>
    </div>
  );
}

export function ProfileCard({
  profile,
  hasWhatsApp,
  reviewCount,
}: {
  profile: AdvisorProfileRow | null;
  hasWhatsApp: boolean;
  reviewCount: number;
}) {
  const checks = [
    { label: "Materias o especialidades", ok: Boolean(profile?.subjects?.length) },
    { label: "Descripción profesional", ok: Boolean(profile?.bio?.trim()) },
    { label: "Tarifa de referencia", ok: Boolean(profile?.hourly_rate) },
    { label: "Avisos por WhatsApp", ok: hasWhatsApp },
  ];
  const done = checks.filter((c) => c.ok).length;
  const pct = Math.round((done / checks.length) * 100);

  return (
    <section aria-label="Perfil profesional" className="rounded-md border border-night/10 bg-white/60 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-night/45">Perfil profesional</p>
          <p className="mt-2 font-display text-[2.4rem] leading-none text-night">{pct}%</p>
          <p className="text-[12.5px] text-night/50">completo</p>
        </div>
        <div className="text-right">
          {profile?.rating_avg && Number(profile.rating_avg) > 0 ? (
            <p className="flex items-center justify-end gap-1 font-display text-[1.6rem] leading-none text-night">
              <Star className="size-4 fill-status-pending text-status-pending" />
              {Number(profile.rating_avg).toFixed(1)}
            </p>
          ) : null}
          <p className="mt-1 text-[12px] text-night/50">
            {reviewCount ? `${reviewCount} ${reviewCount === 1 ? "calificación" : "calificaciones"}` : "Sin calificaciones aún"}
          </p>
        </div>
      </div>
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-night/10">
        <div className="h-full origin-left rounded-full bg-brand-dark motion-safe:animate-[grow_0.9s_0.2s_both]" style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-4 flex flex-col gap-2">
        {checks.map((c) => (
          <li key={c.label} className={`flex items-center gap-2 text-[13px] ${c.ok ? "text-night/70" : "text-night/45"}`}>
            {c.ok ? <Check className="size-3.5 text-status-completed" strokeWidth={3} /> : <Circle className="size-3.5" />}
            {c.label}
          </li>
        ))}
      </ul>
      {profile?.subjects?.length ? (
        <ul className="mt-4 flex flex-wrap gap-1">
          {profile.subjects.slice(0, 6).map((s) => (
            <li key={s} className="rounded-sm bg-stone-soft/70 px-1.5 py-0.5 text-[11.5px] text-night/70">
              {s}
            </li>
          ))}
        </ul>
      ) : null}
      <Link href="/profile" className="mt-5 flex items-center justify-between border-t border-night/10 pt-3 text-[13px] font-semibold text-night hover:text-brand-dark">
        {done === checks.length ? "Editar perfil" : "Completar perfil"}
        <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}
