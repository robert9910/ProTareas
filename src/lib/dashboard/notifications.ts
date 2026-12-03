import type { Viewer } from "@/lib/viewer";
import { getAdvisorData } from "./advisor";
import { getStudentData } from "./student";
import { dueLabel, timeAgo } from "./format";
import type { FeedEvent } from "./types";

// No existe una tabla de notificaciones en la base: el centro de
// notificaciones se arma con eventos reales (propuestas, pagos,
// mensajes, calificaciones) y con pendientes que requieren acción.
// "Leído/pendiente" se guarda por dispositivo (localStorage) en el
// cliente; no se escribe nada en Supabase.

export type ShellNotification = FeedEvent & { ago: string };
export type ShellAttention = { id: string; title: string; detail: string; href: string };

export type ShellData = {
  notifications: ShellNotification[];
  attention: ShellAttention[];
  badges: Record<string, number>;
};

const IMPORTANT: FeedEvent["kind"][] = ["proposal", "payment", "message", "review", "delivery"];

export async function getShellData(viewer: Viewer): Promise<ShellData> {
  const now = Date.now();
  if (viewer.role === "student") {
    const d = await getStudentData(viewer.id);
    const notifications = d.events
      .filter((e) => IMPORTANT.includes(e.kind) && e.kind !== "review")
      .slice(0, 15)
      .map((e) => ({ ...e, ago: timeAgo(e.at, now) }));
    const attention = d.projects
      .filter((p) => p.stage.needsAction)
      .slice(0, 5)
      .map((p) => ({ id: p.id, title: p.stage.label, detail: `${p.subject} — ${p.stage.next}`, href: `/tasks/${p.id}` }));
    const pending = d.comparable.reduce((n, c) => n + c.proposals.length, 0);
    return { notifications, attention, badges: { "/dashboard#propuestas": pending, "/tasks": attention.length } };
  }

  if (viewer.role === "advisor") {
    const d = await getAdvisorData(viewer.id);
    const notifications = d.events
      .filter((e) => e.kind !== "proposal")
      .slice(0, 15)
      .map((e) => ({ ...e, ago: timeAgo(e.at, now) }));
    const attention: ShellAttention[] = d.projects
      .filter((p) => p.status === "assigned" && p.daysLeft !== null && p.daysLeft <= 3)
      .map((p) => ({ id: p.id, title: dueLabel(p.due_date, now) ?? "Fecha límite cercana", detail: p.subject, href: `/tasks/${p.id}` }));
    for (const p of d.projects) {
      if (p.status === "assigned" && p.latestDeliverable?.status === "changes_requested") {
        attention.unshift({ id: `chg-${p.id}`, title: "El estudiante pidió cambios", detail: p.subject, href: `/tasks/${p.id}#entregas` });
      }
    }
    if (!d.settings?.whatsapp_phone) {
      attention.push({
        id: "whatsapp",
        title: "Activa los avisos por WhatsApp",
        detail: "Recibe cada solicitud nueva en cuanto se publica.",
        href: "/profile#whatsapp",
      });
    }
    return {
      notifications,
      attention,
      badges: { "/tasks": d.metrics.available, "/tasks/accepted": d.metrics.active },
    };
  }

  return { notifications: [], attention: [], badges: {} };
}
