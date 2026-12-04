import Link from "next/link";
import { ArrowRight, FolderKanban, History, Inbox, MessagesSquare, Plus } from "lucide-react";
import type { Viewer } from "@/lib/viewer";
import { getStudentData } from "@/lib/dashboard/student";
import { plural } from "@/lib/dashboard/format";
import { ActivityFeed } from "./ActivityFeed";
import { Greeting } from "./Greeting";
import { ProposalCompare } from "./ProposalCompare";
import { StudentProjects } from "./StudentProjects";
import { btnDark, EmptyState, Eyebrow, Page, SectionHead, Stat } from "./ui";

export async function StudentDashboard({ viewer }: { viewer: Viewer }) {
  const { projects, metrics, comparable, events, failed } = await getStudentData(viewer.id);
  const pendingCount = comparable.reduce((n, g) => n + g.proposals.length, 0);

  // Lo que requiere acción primero; luego por fecha.
  const visible = projects
    .filter((p) => p.status !== "cancelled")
    .sort((a, b) => Number(b.stage.needsAction) - Number(a.stage.needsAction))
    .slice(0, 6);

  return (
    <Page>
      <Greeting name={viewer.firstName} text="Este es el estado de tus proyectos. Veamos qué sigue.">
        <Link href="/tasks/new" className={`${btnDark} h-12 px-6`}>
          <Plus className="size-4" strokeWidth={2.5} />
          Publicar nueva solicitud
        </Link>
      </Greeting>

      {failed && (
        <p role="alert" className="mb-6 border-l-2 border-status-rejected bg-status-rejected/[0.06] px-4 py-3 text-sm text-night">
          No pudimos cargar todos tus datos. Recarga la página en un momento.
        </p>
      )}

      <section aria-label="Resumen de actividad" className="grid grid-cols-2 gap-3 lg:grid-cols-[1.35fr_1fr_1fr_1fr]">
        <Stat emphasis label="Proyectos activos" value={metrics.active} hint="En desarrollo con tu asesor" href="/tasks?estado=en-curso" />
        <Stat label="Solicitudes publicadas" value={metrics.published} href="/tasks" />
        <Stat label="Propuestas recibidas" value={metrics.proposalsReceived} hint={pendingCount ? `${pendingCount} por decidir` : undefined} href="#propuestas" />
        <Stat label="Por revisar" value={metrics.toReview} hint="Entregas por calificar" href="/tasks?estado=accion" />
      </section>

      {projects.length === 0 ? (
        <div id="propuestas" className="mt-12 scroll-mt-24">
          <EmptyState
            mark="01"
            title="Todavía no tienes proyectos activos."
            text="Cuéntanos qué necesitas y encuentra al especialista adecuado. Publicar es gratis y recibirás propuestas de asesores."
            action={{ href: "/tasks/new", label: "Publicar mi primera solicitud" }}
          />
        </div>
      ) : (
        <div className="mt-12 grid gap-12 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-14">
          <div className="flex min-w-0 flex-col gap-14">
            <section>
              <SectionHead eyebrow="Centro de proyectos" title="Mis proyectos" action={{ href: "/tasks", label: "Ver todos" }} />
              {visible.length ? (
                <StudentProjects projects={visible} />
              ) : (
                <div className="mt-5">
                  <EmptyState compact title="No hay proyectos en curso." text="Tus solicitudes canceladas siguen en el historial." action={{ href: "/tasks/new", label: "Publicar solicitud" }} />
                </div>
              )}
            </section>

            <section>
              <SectionHead
                id="propuestas"
                eyebrow="Para comparar"
                title={
                  <>
                    Propuestas recibidas
                    {pendingCount > 0 && <span className="ml-3 align-middle font-mono text-[13px] text-night/45">{pendingCount}</span>}
                  </>
                }
              />
              <div className="mt-5">
                {comparable.length ? (
                  <ProposalCompare groups={comparable} />
                ) : (
                  <EmptyState
                    compact
                    mark="§"
                    title="Sin propuestas por decidir."
                    text="Cuando un asesor envíe una propuesta a una de tus solicitudes abiertas, podrás compararla aquí."
                  />
                )}
              </div>
            </section>
          </div>

          <aside className="flex flex-col gap-12">
            <section aria-label="Accesos rápidos" className="rounded-md bg-night p-5 text-paper">
              <Eyebrow className="text-paper/45">Accesos rápidos</Eyebrow>
              <ul className="mt-3 flex flex-col">
                {[
                  { href: "/tasks/new", label: "Publicar solicitud", icon: Plus },
                  { href: "/tasks", label: "Consultar mis proyectos", icon: FolderKanban },
                  { href: "#propuestas", label: "Revisar propuestas", icon: Inbox, count: pendingCount },
                  { href: "/messages", label: "Abrir mensajes", icon: MessagesSquare },
                  { href: "/tasks?estado=completados", label: "Consultar historial", icon: History },
                ].map(({ href, label, icon: Icon, count }) => (
                  <li key={href}>
                    <Link href={href} className="group flex items-center gap-3 border-b border-white/[0.07] py-3 text-[14px] text-paper/80 transition hover:text-paper">
                      <Icon className="size-4 text-brand" />
                      <span className="flex-1">{label}</span>
                      {count ? <span className="font-mono text-[11px] text-brand">{count}</span> : null}
                      <ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <SectionHead eyebrow="Movimientos" title="Actividad reciente" />
              <ActivityFeed events={events.slice(0, 8)} empty="Todavía no hay movimientos." />
              {events.length > 8 && (
                <p className="mt-2 text-[12.5px] text-night/45">Mostrando 8 de {plural(events.length, "evento", "eventos")}.</p>
              )}
            </section>
          </aside>
        </div>
      )}
    </Page>
  );
}
