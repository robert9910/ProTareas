import Link from "next/link";
import { ArrowRight, CalendarClock, Star } from "lucide-react";
import { STUDENT_STEPS, type StudentProject } from "@/lib/dashboard/student";
import { dueLabel, formatDate, formatMoney, plural } from "@/lib/dashboard/format";
import { Badge, Steps } from "./ui";

// Lista de proyectos del estudiante. En escritorio es una "tabla"
// editorial; en móvil cada fila se apila como tarjeta.
export function StudentProjects({ projects }: { projects: StudentProject[] }) {
  return (
    <ul className="flex flex-col divide-y divide-night/10 border-b border-night/10">
      {projects.map((p, i) => (
        <li key={p.id} className="motion-safe:animate-[rise_0.5s_both]" style={{ animationDelay: `${i * 50}ms` }}>
          <ProjectRow project={p} />
        </li>
      ))}
    </ul>
  );
}

function ProjectRow({ project: p }: { project: StudentProject }) {
  const due = p.status === "assigned" || p.status === "open" ? dueLabel(p.due_date) : null;
  return (
    <Link
      href={`/tasks/${p.id}`}
      className="group grid gap-x-8 gap-y-3 py-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] md:items-center md:px-3 md:hover:bg-white/70"
    >
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3 md:block">
          <p className="truncate text-[16px] font-semibold text-night">{p.subject}</p>
          <span className="md:hidden">
            <Badge tone={p.stage.tone}>{p.stage.label}</Badge>
          </span>
        </div>
        <p className="mt-0.5 line-clamp-1 text-[13.5px] text-night/55">{p.description}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.08em] text-night/45">
          <span>Publicada {formatDate(p.created_at)}</span>
          {p.budget && <span>Presupuesto {formatMoney(p.budget)}</span>}
          {due && (
            <span className="flex items-center gap-1 text-night/60">
              <CalendarClock className="size-3" />
              {due}
            </span>
          )}
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <div className="hidden items-center justify-between gap-2 md:flex">
          <Badge tone={p.stage.tone}>{p.stage.label}</Badge>
          {p.acceptedProposal && <span className="font-mono text-[12px] text-night/60">{formatMoney(p.acceptedProposal.price)}</span>}
        </div>
        {p.status !== "cancelled" && <Steps steps={STUDENT_STEPS} step={p.stage.step} tone={p.stage.tone} />}
        <p className={`text-[13px] ${p.stage.needsAction ? "font-semibold text-night" : "text-night/55"}`}>
          {p.stage.needsAction && <span className="mr-1.5 inline-block size-1.5 -translate-y-px rounded-full bg-brand-dark align-middle" />}
          {p.stage.next}
        </p>
        {p.acceptedProposal && (
          <p className="text-[12.5px] text-night/55">
            {p.advisorName ?? "Asesor asignado"}
            {p.advisor?.subjects?.length ? ` · ${p.advisor.subjects.slice(0, 2).join(", ")}` : ""}
            {p.advisor?.rating_avg ? (
              <span className="ml-1.5 inline-flex items-center gap-0.5 text-night/70">
                <Star className="size-3 fill-status-pending text-status-pending" />
                {Number(p.advisor.rating_avg).toFixed(1)}
              </span>
            ) : null}
          </p>
        )}
        {!p.acceptedProposal && p.status === "open" && p.proposals.length > 0 && (
          <p className="text-[12.5px] text-night/45">{plural(p.proposals.length, "propuesta", "propuestas")} en total</p>
        )}
      </div>

      <span className="hidden size-9 items-center justify-center rounded-full border border-night/10 text-night/40 transition group-hover:border-night group-hover:bg-night group-hover:text-paper md:flex">
        <ArrowRight className="size-4" />
      </span>
    </Link>
  );
}
