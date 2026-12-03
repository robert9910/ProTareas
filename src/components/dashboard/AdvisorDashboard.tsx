import Link from "next/link";
import { BellRing, Briefcase, Compass } from "lucide-react";
import type { Viewer } from "@/lib/viewer";
import { getAdvisorData } from "@/lib/dashboard/advisor";
import { toOpportunityCards, toProposalItems } from "@/lib/dashboard/advisor-view";
import { ActivityFeed } from "./ActivityFeed";
import { AdvisorProjectList, DeliveryTracker, ProfileCard } from "./AdvisorWork";
import { Greeting } from "./Greeting";
import { MyProposals } from "./MyProposals";
import { OpportunityBoard } from "./OpportunityBoard";
import { btnDark, btnGhost, EmptyState, Page, SectionHead, Stat } from "./ui";

export async function AdvisorDashboard({ viewer }: { viewer: Viewer }) {
  const d = await getAdvisorData(viewer.id);
  const m = d.metrics;
  const active = d.projects.filter((p) => p.status === "assigned").sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999));

  return (
    <Page>
      <Greeting name={viewer.firstName} text="Estas son tus oportunidades y actividades de hoy.">
        <Link href="/tasks" className={`${btnDark} h-12 px-6`}>
          <Compass className="size-4" />
          Explorar solicitudes
        </Link>
        <Link href="/tasks/accepted" className={`${btnGhost} h-12 px-6`}>
          <Briefcase className="size-4" />
          Gestionar mis proyectos
        </Link>
      </Greeting>

      {d.failed && (
        <p role="alert" className="mb-6 border-l-2 border-status-rejected bg-status-rejected/[0.06] px-4 py-3 text-sm text-night">
          No pudimos cargar todos tus datos. Recarga la página en un momento.
        </p>
      )}

      {!d.settings?.whatsapp_phone && (
        <Link
          href="/profile#whatsapp"
          className="group mb-8 flex items-center gap-4 border-l-2 border-brand bg-brand/[0.07] px-5 py-4 text-[14px] text-night transition hover:bg-brand/[0.12]"
        >
          <BellRing className="size-5 shrink-0 text-brand-dark" />
          <span className="flex-1">
            <strong className="font-semibold">Recibe las solicitudes nuevas en tu WhatsApp.</strong>{" "}
            <span className="text-night/65">Agrega tu número y te avisamos en cuanto un estudiante publique.</span>
          </span>
          <span className="hidden text-[13px] font-semibold text-brand-dark sm:inline">Activar</span>
        </Link>
      )}

      <section aria-label="Resumen profesional" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-[1.35fr_1fr_1fr_1fr_1fr_1fr]">
        <Stat emphasis label="Solicitudes disponibles" value={m.available} hint="Abiertas, sin tu propuesta" href="/tasks" />
        <Stat label="Propuestas enviadas" value={m.sent} hint={m.waiting ? `${m.waiting} esperando respuesta` : undefined} href="#propuestas" />
        <Stat label="Aceptadas" value={m.accepted} />
        <Stat label="Proyectos activos" value={m.active} href="/tasks/accepted" />
        <Stat label="Entregas próximas" value={m.dueSoon} hint="Vencen en 3 días o menos" href="#entregas" />
        <Stat label="Completados" value={m.completed} href="/tasks/accepted?estado=entregados" />
      </section>

      <div className="mt-12 grid gap-12 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-14">
        <div className="flex min-w-0 flex-col gap-14">
          <section>
            <SectionHead eyebrow="Para ti" title="Oportunidades" action={{ href: "/tasks", label: "Ver todas" }} />
            <div className="mt-5">
              <OpportunityBoard items={toOpportunityCards(d.opportunities)} limit={4} showAllHref="/tasks" />
            </div>
          </section>

          {active.length > 0 && (
            <section>
              <SectionHead eyebrow="Trabajo comprometido" title="Mis proyectos" action={{ href: "/tasks/accepted", label: "Ver todos" }} />
              <div className="mt-2">
                <AdvisorProjectList projects={active.slice(0, 4)} />
              </div>
            </section>
          )}

          <section>
            <SectionHead id="propuestas" eyebrow="Seguimiento" title="Mis propuestas" />
            {d.myProposals.length ? (
              <MyProposals items={toProposalItems(d.myProposals)} limit={8} />
            ) : (
              <div className="mt-5">
                <EmptyState
                  compact
                  mark="→"
                  title="Aún no envías propuestas."
                  text="Elige una solicitud que encaje con tu experiencia y envía tu precio y un mensaje al estudiante."
                  action={{ href: "/tasks", label: "Explorar solicitudes" }}
                />
              </div>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-12">
          <ProfileCard profile={d.profile} hasWhatsApp={Boolean(d.settings?.whatsapp_phone)} reviewCount={d.reviewCount} />
          <section>
            <SectionHead id="entregas" eyebrow="Control" title="Entregas y seguimiento" />
            <DeliveryTracker projects={d.projects} />
          </section>
          <section>
            <SectionHead eyebrow="Movimientos" title="Actividad reciente" />
            <ActivityFeed events={d.events.slice(0, 8)} empty="Todavía no hay movimientos." />
          </section>
        </aside>
      </div>
    </Page>
  );
}
