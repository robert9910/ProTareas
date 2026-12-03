import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { getViewer } from "@/lib/viewer";
import { getStudentData, type StudentProject } from "@/lib/dashboard/student";
import { getAdvisorData } from "@/lib/dashboard/advisor";
import { toOpportunityCards } from "@/lib/dashboard/advisor-view";
import { StudentProjects } from "@/components/dashboard/StudentProjects";
import { OpportunityBoard } from "@/components/dashboard/OpportunityBoard";
import { btnDark, EmptyState, Eyebrow, Page } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Proyectos" };

const FILTERS: { key: string; label: string; test: (p: StudentProject) => boolean }[] = [
  { key: "todos", label: "Todos", test: () => true },
  { key: "accion", label: "Requieren acción", test: (p) => p.stage.needsAction },
  { key: "en-curso", label: "En curso", test: (p) => (p.status === "open" || p.status === "assigned") && !p.stage.needsAction },
  { key: "completados", label: "Historial", test: (p) => p.status === "completed" },
  { key: "canceladas", label: "Canceladas", test: (p) => p.status === "cancelled" },
];

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const viewer = await getViewer();
  if (viewer.isAdmin) redirect("/admin/payments");
  const { q = "", estado = "todos" } = await searchParams;

  if (viewer.role === "advisor") {
    const d = await getAdvisorData(viewer.id);
    return (
      <Page>
        <div className="mb-8 max-w-2xl">
          <Eyebrow>Solicitudes abiertas</Eyebrow>
          <h2 className="mt-2 font-display text-[2.6rem] leading-none text-night sm:text-[3.2rem]">Oportunidades para ti</h2>
          <p className="mt-3 text-[15px] text-night/60">
            Revisa los detalles de cada solicitud y envía tu propuesta. Solo se muestran solicitudes que siguen abiertas.
          </p>
        </div>
        <OpportunityBoard items={toOpportunityCards(d.opportunities)} initialQuery={q} />
      </Page>
    );
  }

  const { projects } = await getStudentData(viewer.id);
  const filter = FILTERS.find((f) => f.key === estado) ?? FILTERS[0];
  const nq = norm(q.trim());
  const list = projects.filter((p) => filter.test(p) && (!nq || norm(`${p.subject} ${p.description}`).includes(nq)));
  const qs = (key: string) => {
    const sp = new URLSearchParams();
    if (key !== "todos") sp.set("estado", key);
    if (q) sp.set("q", q);
    const s = sp.toString();
    return s ? `/tasks?${s}` : "/tasks";
  };

  return (
    <Page>
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Eyebrow>Centro de proyectos</Eyebrow>
          <h2 className="mt-2 font-display text-[2.6rem] leading-none text-night sm:text-[3.2rem]">Mis proyectos</h2>
        </div>
        <Link href="/tasks/new" className={`${btnDark} self-start sm:self-auto`}>
          <Plus className="size-4" strokeWidth={2.5} />
          Publicar solicitud
        </Link>
      </div>

      <nav aria-label="Filtrar proyectos" className="-mx-1 flex gap-1 overflow-x-auto border-b border-night/10 px-1 [scrollbar-width:none]">
        {FILTERS.map((f) => {
          const count = projects.filter(f.test).length;
          const active = f.key === filter.key;
          return (
            <Link
              key={f.key}
              href={qs(f.key)}
              aria-current={active ? "page" : undefined}
              className={`relative flex h-11 items-center whitespace-nowrap px-3 text-[13.5px] font-medium transition ${active ? "text-night" : "text-night/50 hover:text-night"}`}
            >
              {f.label}
              <span className="ml-1.5 font-mono text-[11px] opacity-60">{count}</span>
              {active && <span className="absolute inset-x-3 -bottom-px h-0.5 bg-night" />}
            </Link>
          );
        })}
      </nav>

      {q && (
        <p className="mt-4 text-[13.5px] text-night/60">
          Resultados para <strong className="text-night">“{q}”</strong> ·{" "}
          <Link href={qs(filter.key).replace(/[?&]q=[^&]*/, "")} className="font-semibold text-brand-dark hover:underline">
            Quitar búsqueda
          </Link>
        </p>
      )}

      <div className="mt-2">
        {projects.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              mark="01"
              title="Todavía no tienes proyectos activos."
              text="Cuéntanos qué necesitas y encuentra al especialista adecuado."
              action={{ href: "/tasks/new", label: "Publicar mi primera solicitud" }}
            />
          </div>
        ) : list.length ? (
          <StudentProjects projects={list} />
        ) : (
          <div className="mt-6">
            <EmptyState compact title="Nada por aquí." text={q ? "Ningún proyecto coincide con tu búsqueda." : "No tienes proyectos en este estado."} />
          </div>
        )}
      </div>
    </Page>
  );
}
