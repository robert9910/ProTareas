import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/viewer";
import { getAdvisorData, type AdvisorProject } from "@/lib/dashboard/advisor";
import { AdvisorProjectList, DeliveryTracker } from "@/components/dashboard/AdvisorWork";
import { EmptyState, Eyebrow, Page, SectionHead } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Mis proyectos" };

const FILTERS: { key: string; label: string; test: (p: AdvisorProject) => boolean }[] = [
  { key: "activos", label: "Activos", test: (p) => p.status === "assigned" },
  { key: "entregados", label: "Entregados", test: (p) => p.status === "completed" },
  { key: "todos", label: "Todos", test: () => true },
];

const SORTS: Record<string, { label: string; fn: (a: AdvisorProject, b: AdvisorProject) => number }> = {
  limite: { label: "Fecha límite", fn: (a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999) },
  recientes: { label: "Más recientes", fn: (a, b) => b.proposalDate.localeCompare(a.proposalDate) },
};

export default async function AcceptedTasksPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; orden?: string }>;
}) {
  const viewer = await getViewer();
  if (viewer.role !== "advisor") redirect("/dashboard");
  const { estado = "activos", orden = "limite" } = await searchParams;
  const { projects } = await getAdvisorData(viewer.id);

  const filter = FILTERS.find((f) => f.key === estado) ?? FILTERS[0];
  const sort = SORTS[orden] ?? SORTS.limite;
  const list = projects.filter(filter.test).sort(sort.fn);
  const href = (e: string, o: string) => `/tasks/accepted?estado=${e}&orden=${o}`;

  return (
    <Page>
      <div className="mb-8 max-w-2xl">
        <Eyebrow>Trabajo comprometido</Eyebrow>
        <h2 className="mt-2 font-display text-[2.6rem] leading-none text-night sm:text-[3.2rem]">Mis proyectos</h2>
        <p className="mt-3 text-[15px] text-night/60">Proyectos con tu propuesta aceptada y el pago verificado.</p>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          mark="→"
          title="Aún no tienes proyectos asignados."
          text="Cuando un estudiante elija tu propuesta y se verifique su pago, el proyecto aparecerá aquí."
          action={{ href: "/tasks", label: "Explorar solicitudes" }}
        />
      ) : (
        <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-night/10">
              <nav aria-label="Filtrar por estado" className="flex gap-1">
                {FILTERS.map((f) => {
                  const active = f.key === filter.key;
                  return (
                    <Link
                      key={f.key}
                      href={href(f.key, orden)}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex h-11 items-center px-3 text-[13.5px] font-medium ${active ? "text-night" : "text-night/50 hover:text-night"}`}
                    >
                      {f.label}
                      <span className="ml-1.5 font-mono text-[11px] opacity-60">{projects.filter(f.test).length}</span>
                      {active && <span className="absolute inset-x-3 -bottom-px h-0.5 bg-night" />}
                    </Link>
                  );
                })}
              </nav>
              <div className="flex items-center gap-2 pb-2 text-[12.5px] text-night/55 sm:pb-0">
                Ordenar:
                {Object.entries(SORTS).map(([k, s]) => (
                  <Link
                    key={k}
                    href={href(filter.key, k)}
                    aria-current={sort === s ? "true" : undefined}
                    className={`rounded-full px-2.5 py-1 ${sort === s ? "bg-night text-paper" : "hover:bg-white"}`}
                  >
                    {s.label}
                  </Link>
                ))}
              </div>
            </div>
            {list.length ? (
              <AdvisorProjectList projects={list} withActions />
            ) : (
              <p className="py-8 text-[14px] text-night/50">No tienes proyectos en este estado.</p>
            )}
          </div>
          <aside>
            <SectionHead eyebrow="Control" title="Entregas" />
            <DeliveryTracker projects={projects} />
          </aside>
        </div>
      )}
    </Page>
  );
}
