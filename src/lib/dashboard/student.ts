import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, plural } from "./format";
import type {
  AdvisorProfileRow,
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
  hasReview: boolean;
};

export function stageFor(
  task: TaskRow,
  proposals: ProposalRow[],
  payments: PaymentRow[],
  hasReview: boolean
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
        : { key: "review", label: "Entrega recibida", tone: "pending", step: 4, next: "Revisa la entrega y califica a tu asesor", needsAction: true };
    case "assigned":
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

  const [proposalsRes, paymentsRes, reviewsRes, messagesRes] = taskIds.length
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
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const proposals = (proposalsRes.data ?? []) as ProposalRow[];
  const payments = (paymentsRes.data ?? []) as PaymentRow[];
  const reviews = (reviewsRes.data ?? []) as ReviewRow[];
  const messages = (messagesRes.data ?? []) as MessageRow[];

  const advisorIds = [...new Set(proposals.map((p) => p.advisor_id))];
  const { data: profileData } = advisorIds.length
    ? await supabase
        .from("advisor_profiles")
        .select("user_id, subjects, bio, hourly_rate, rating_avg")
        .in("user_id", advisorIds)
    : { data: [] };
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
      hasReview,
      stage: stageFor(task, own, payments.filter((p) => p.task_id === task.id), hasReview),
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
      title: "Mensaje de tu asesor",
      detail: m.content.length > 80 ? `${m.content.slice(0, 80)}…` : m.content,
      href: `/tasks/${m.task_id}#mensajes`,
      at: m.created_at,
      tone: "progress",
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
