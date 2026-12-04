import { isExpired } from "@/lib/tasks";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, plural } from "./format";
import { getDisplayNames, latestBy } from "./names";
import type {
  AdvisorProfileRow,
  DeliverableRow,
  FeedEvent,
  MessageRow,
  PaymentRow,
  ProposalRow,
  ReviewRow,
  TaskRow,
  Tone,
} from "./types";

// Etapas del flujo real: publicada → propuestas → pago verificado →
// en desarrollo → entregada. El "progreso" es la etapa alcanzada, no un
// porcentaje inventado.
export const STUDENT_STEPS = ["Publicada", "Propuestas", "Pago", "En desarrollo", "Entregada"];

export type StudentStage = {
  key: string;
  label: string;
  tone: Tone;
  step: number; // índice en STUDENT_STEPS ya alcanzado
  next: string;
  needsAction: boolean;
};

export type StudentProject = TaskRow & {
  stage: StudentStage;
  proposals: ProposalRow[];
  pendingProposals: ProposalRow[];
  acceptedProposal: ProposalRow | null;
  advisor: AdvisorProfileRow | null;
  advisorName: string | null;
  latestDeliverable: DeliverableRow | null;
  hasReview: boolean;
};

export function stageFor(
  task: TaskRow,
  proposals: ProposalRow[],
  payments: PaymentRow[],
  hasReview: boolean,
  latestDeliverable: DeliverableRow | null = null
): StudentStage {
  const pending = proposals.filter((p) => p.status === "pending");
  const inReview = payments.find((p) => p.status === "pending_review" || p.status === "processing");
  const latestPayment = [...payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

  switch (task.status) {
    case "cancelled":
      return { key: "cancelled", label: "Cancelada", tone: "muted", step: 0, next: "Solicitud cancelada", needsAction: false };
    case "completed":
      return hasReview
        ? { key: "done", label: "Completado", tone: "done", step: 4, next: "Proyecto cerrado y calificado", needsAction: false }
        : { key: "review", label: "Califica a tu asesor", tone: "pending", step: 4, next: "Cuéntanos cómo te fue con la entrega", needsAction: true };
    case "assigned":
      if (latestDeliverable?.status === "submitted") {
        return {
          key: "review",
          label: "Entrega recibida",
          tone: "pending",
          step: 3,
          next: `Revisa la versión ${latestDeliverable.version}: apruébala o pide cambios`,
          needsAction: true,
        };
      }
      if (latestDeliverable?.status === "changes_requested") {
        return { key: "progress", label: "Cambios solicitados", tone: "progress", step: 3, next: "Tu asesor está haciendo los cambios que pediste", needsAction: false };
      }
      return { key: "progress", label: "En desarrollo", tone: "progress", step: 3, next: "Tu asesor está trabajando en la entrega", needsAction: false };
  }

  // open
  if (inReview) {
    return inReview.status === "processing"
      ? { key: "payment", label: "Pago en proceso", tone: "pending", step: 2, next: "Mercado Pago está acreditando tu pago", needsAction: false }
      : { key: "payment", label: "Pago en revisión", tone: "pending", step: 2, next: "Estamos verificando tu comprobante", needsAction: false };
  }
  if ((latestPayment?.status === "rejected" || latestPayment?.status === "refunded") && pending.length) {
    const mp = latestPayment.provider === "mercadopago";
    return {
      key: "payment-rejected",
      label: latestPayment.status === "refunded" ? "Pago devuelto" : mp ? "Pago no completado" : "Comprobante rechazado",
      tone: "alert",
      step: 1,
      next: mp ? "Intenta pagar de nuevo" : "Sube un nuevo comprobante de pago",
      needsAction: true,
    };
  }
  if (isExpired(task)) {
    return {
      key: "expired",
      label: "Vencida",
      tone: "alert",
      step: pending.length ? 1 : 0,
      next: pending.length
        ? "La fecha límite ya pasó: acuerda una nueva por el chat antes de pagar, o cancela la solicitud"
        : "Nadie la tomó a tiempo y ya no recibe propuestas: cancélala o publica una nueva",
      needsAction: true,
    };
  }
  if (pending.length) {
    return {
      key: "proposals",
      label: "Propuestas recibidas",
      tone: "open",
      step: 1,
      next: `Compara ${plural(pending.length, "propuesta", "propuestas")} y elige una`,
      needsAction: true,
    };
  }
  return { key: "waiting", label: "Esperando propuestas", tone: "muted", step: 0, next: "Los asesores están revisando tu solicitud", needsAction: false };
}

export const getStudentData = cache(async (studentId: string) => {
  const supabase = await createClient();

  const { data: taskData, error } = await supabase
    .from("tasks")
    .select("id, student_id, subject, description, budget, due_date, status, file_url, created_at")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false })
    .limit(100);

  const tasks = (taskData ?? []) as TaskRow[];
  const taskIds = tasks.map((t) => t.id);

  const [proposalsRes, paymentsRes, reviewsRes, messagesRes, deliverablesRes] = taskIds.length
    ? await Promise.all([
        supabase
          .from("proposals")
          .select("id, task_id, advisor_id, price, message, status, created_at")
          .in("task_id", taskIds)
          .order("created_at", { ascending: false }),
        supabase
          .from("payments")
          .select("id, task_id, proposal_id, status, amount, provider, created_at")
          .eq("student_id", studentId),
        supabase
          .from("reviews")
          .select("task_id, advisor_id, rating, created_at")
          .eq("student_id", studentId),
        supabase
          .from("messages")
          .select("id, task_id, sender_id, content, created_at")
          .in("task_id", taskIds)
          .neq("sender_id", studentId)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("deliverables")
          .select("id, task_id, advisor_id, version, note, files, status, feedback, created_at, reviewed_at")
          .in("task_id", taskIds)
          .order("version", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const proposals = (proposalsRes.data ?? []) as ProposalRow[];
  const payments = (paymentsRes.data ?? []) as PaymentRow[];
  const reviews = (reviewsRes.data ?? []) as ReviewRow[];
  const messages = (messagesRes.data ?? []) as MessageRow[];
  const deliverables = (deliverablesRes.data ?? []) as DeliverableRow[];
  const latestDeliverable = latestBy(deliverables);

  const advisorIds = [...new Set(proposals.map((p) => p.advisor_id))];
  const [{ data: profileData }, names] = await Promise.all([
    advisorIds.length
      ? supabase.from("advisor_profiles").select("user_id, subjects, bio, hourly_rate, rating_avg").in("user_id", advisorIds)
      : Promise.resolve({ data: [] }),
    getDisplayNames(supabase, advisorIds),
  ]);
  const profiles = new Map(((profileData ?? []) as AdvisorProfileRow[]).map((p) => [p.user_id, p]));

  const reviewed = new Set(reviews.map((r) => r.task_id));

  const projects: StudentProject[] = tasks.map((task) => {
    const own = proposals.filter((p) => p.task_id === task.id);
    const accepted = own.find((p) => p.status === "accepted") ?? null;
    const hasReview = reviewed.has(task.id);
    return {
      ...task,
      proposals: own,
      pendingProposals: own.filter((p) => p.status === "pending"),
      acceptedProposal: accepted,
      advisor: accepted ? profiles.get(accepted.advisor_id) ?? null : null,
      advisorName: accepted ? names.get(accepted.advisor_id) ?? null : null,
      latestDeliverable: latestDeliverable.get(task.id) ?? null,
      hasReview,
      stage: stageFor(task, own, payments.filter((p) => p.task_id === task.id), hasReview, latestDeliverable.get(task.id) ?? null),
    };
  });

  const metrics = {
    published: tasks.length,
    proposalsReceived: proposals.length,
    active: tasks.filter((t) => t.status === "assigned").length,
    toReview: projects.filter((p) => p.stage.key === "review").length,
  };

  // Propuestas que el estudiante todavía puede elegir: pendientes y en
  // una solicitud abierta sin un comprobante en revisión.
  const comparable = projects
    .filter((p) => p.status === "open" && p.stage.key !== "payment" && p.pendingProposals.length)
    .map((p) => ({
      task: p,
      proposals: p.pendingProposals.map((proposal) => ({
        ...proposal,
        profile: profiles.get(proposal.advisor_id) ?? null,
        name: names.get(proposal.advisor_id) ?? null,
      })),
    }));

  const subjectById = new Map(tasks.map((t) => [t.id, t.subject]));
  const events: FeedEvent[] = [
    ...tasks.map<FeedEvent>((t) => ({
      id: `t-${t.id}`,
      kind: "task",
      title: "Publicaste una solicitud",
      detail: t.subject,
      href: `/tasks/${t.id}`,
      at: t.created_at,
      tone: "muted",
    })),
    ...proposals.map<FeedEvent>((p) => ({
      id: `p-${p.id}`,
      kind: "proposal",
      title: p.status === "accepted" ? "Propuesta aceptada" : "Nueva propuesta recibida",
      detail: `${subjectById.get(p.task_id) ?? "Solicitud"} · ${formatMoney(p.price)}`,
      href: `/tasks/${p.task_id}`,
      at: p.created_at,
      tone: p.status === "accepted" ? "done" : "open",
    })),
    ...payments.map<FeedEvent>((p) => ({
      id: `pay-${p.id}`,
      kind: "payment",
      title: {
        approved: "Pago verificado",
        processing: "Pago en proceso",
        rejected: p.provider === "mercadopago" ? "Pago no completado" : "Comprobante rechazado",
        refunded: "Pago devuelto",
        pending_review: "Comprobante enviado a revisión",
      }[p.status],
      detail: subjectById.get(p.task_id) ?? undefined,
      href: `/tasks/${p.task_id}`,
      at: p.created_at, // fecha de envío del comprobante (no hay fecha de revisión)
      tone: p.status === "approved" ? "done" : p.status === "rejected" || p.status === "refunded" ? "alert" : "pending",
    })),
    ...messages.map<FeedEvent>((m) => ({
      id: `m-${m.id}`,
      kind: "message",
      title: names.get(m.sender_id) ? `Mensaje de ${names.get(m.sender_id)}` : "Mensaje de tu asesor",
      detail: m.content.length > 80 ? `${m.content.slice(0, 80)}…` : m.content,
      href: `/tasks/${m.task_id}#mensajes`,
      at: m.created_at,
      tone: "progress",
    })),
    ...deliverables.map<FeedEvent>((d) => ({
      id: `d-${d.id}`,
      kind: "delivery",
      title:
        d.status === "approved"
          ? "Aprobaste una entrega"
          : d.status === "changes_requested"
            ? "Pediste cambios en una entrega"
            : `Nueva entrega recibida (versión ${d.version})`,
      detail: subjectById.get(d.task_id) ?? undefined,
      href: `/tasks/${d.task_id}#entregas`,
      at: d.reviewed_at ?? d.created_at,
      tone: d.status === "approved" ? "done" : d.status === "submitted" ? "pending" : "progress",
    })),
    ...reviews.map<FeedEvent>((r) => ({
      id: `r-${r.task_id}`,
      kind: "review",
      title: "Calificaste un proyecto",
      detail: `${subjectById.get(r.task_id) ?? ""} · ${r.rating}/5`,
      href: `/tasks/${r.task_id}`,
      at: r.created_at,
      tone: "done",
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return { projects, metrics, comparable, events, messages, failed: Boolean(error) };
});
