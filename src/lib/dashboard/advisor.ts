import { cache } from "react";
import { notExpiredFilter } from "@/lib/tasks";
import { createClient } from "@/lib/supabase/server";
import { daysUntil, formatMoney } from "./format";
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

export type ProposalOutcome = { key: "waiting" | "paying" | "won" | "delivered" | "lost" | "closed"; label: string; detail: string; tone: Tone };

/** Qué pasó con una propuesta, según el estado real de propuesta, tarea y pago. */
function outcomeFor(p: ProposalRow, task: TaskRow | undefined, payment: PaymentRow | undefined): ProposalOutcome {
  if (p.status === "accepted") {
    return task?.status === "completed"
      ? { key: "delivered", label: "Entregada", detail: "Marcaste el proyecto como entregado", tone: "done" }
      : { key: "won", label: "Aceptada", detail: "Pago verificado: el proyecto es tuyo", tone: "progress" };
  }
  if (p.status === "rejected") {
    return task?.status === "assigned" || task?.status === "completed"
      ? { key: "lost", label: "No seleccionada", detail: "El estudiante eligió otra propuesta", tone: "muted" }
      : { key: "lost", label: "Rechazada", detail: "El estudiante descartó esta propuesta", tone: "muted" };
  }
  if (task?.status === "cancelled") {
    return { key: "closed", label: "Solicitud cancelada", detail: "El estudiante canceló la solicitud", tone: "muted" };
  }
  if (payment?.status === "pending_review" || payment?.status === "processing") {
    return { key: "paying", label: "Pago en proceso", detail: "El estudiante eligió tu propuesta y su pago se está confirmando", tone: "pending" };
  }
  return { key: "waiting", label: "Esperando respuesta", detail: "El estudiante aún no decide", tone: "open" };
}

export type AdvisorProposal = ProposalRow & { task: TaskRow | null; outcome: ProposalOutcome };

export type AdvisorProject = TaskRow & {
  price: number;
  proposalDate: string;
  review: ReviewRow | null;
  daysLeft: number | null;
  studentName: string | null;
  latestDeliverable: DeliverableRow | null;
  payment: PaymentRow | null;
};

export type Opportunity = TaskRow & { myProposal: ProposalRow | null };

export const getAdvisorData = cache(async (advisorId: string) => {
  const supabase = await createClient();

  const [proposalsRes, openRes, openCountRes, paymentsRes, reviewsRes, profileRes, settingsRes] = await Promise.all([
    supabase
      .from("proposals")
      .select("id, task_id, advisor_id, price, message, status, created_at")
      .eq("advisor_id", advisorId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("tasks")
      .select("id, student_id, subject, description, budget, due_date, status, file_url, created_at")
      .eq("status", "open")
      .neq("student_id", advisorId)
      .or(notExpiredFilter())
      .order("created_at", { ascending: false })
      .limit(60),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("status", "open")
      .neq("student_id", advisorId)
      .or(notExpiredFilter()),
    supabase
      .from("payments")
      .select("id, task_id, proposal_id, status, amount, provider, payout_amount, payout_at, created_at")
      .eq("advisor_id", advisorId)
      .neq("status", "refunded"),
    supabase
      .from("reviews")
      .select("task_id, advisor_id, rating, created_at")
      .eq("advisor_id", advisorId),
    supabase
      .from("advisor_profiles")
      .select("user_id, subjects, bio, hourly_rate, rating_avg")
      .eq("user_id", advisorId)
      .maybeSingle(),
    supabase
      .from("notification_settings")
      .select("whatsapp_phone, notify_new_tasks")
      .eq("user_id", advisorId)
      .maybeSingle(),
  ]);

  const proposals = (proposalsRes.data ?? []) as ProposalRow[];
  const openTasks = (openRes.data ?? []) as TaskRow[];
  const payments = (paymentsRes.data ?? []) as PaymentRow[];
  const reviews = (reviewsRes.data ?? []) as ReviewRow[];

  // Tareas de mis propuestas que no vinieron en la lista de abiertas.
  const known = new Map(openTasks.map((t) => [t.id, t]));
  const missing = [...new Set(proposals.map((p) => p.task_id))].filter((id) => !known.has(id));
  if (missing.length) {
    const { data } = await supabase
      .from("tasks")
      .select("id, student_id, subject, description, budget, due_date, status, file_url, created_at")
      .in("id", missing);
    for (const t of (data ?? []) as TaskRow[]) known.set(t.id, t);
  }

  const acceptedTaskIds = proposals.filter((p) => p.status === "accepted").map((p) => p.task_id);
  const studentIds = [...new Set(proposals.map((p) => known.get(p.task_id)?.student_id ?? ""))];
  const [{ data: messageData }, { data: deliverableData }, names] = await Promise.all([
    proposals.length
      ? supabase
          .from("messages")
          .select("id, task_id, sender_id, content, created_at")
          .in("task_id", [...new Set(proposals.map((p) => p.task_id))])
          .neq("sender_id", advisorId)
          .order("created_at", { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [] }),
    acceptedTaskIds.length
      ? supabase
          .from("deliverables")
          .select("id, task_id, advisor_id, version, note, files, status, feedback, created_at, reviewed_at")
          .in("task_id", acceptedTaskIds)
          .order("version", { ascending: false })
      : Promise.resolve({ data: [] }),
    getDisplayNames(supabase, studentIds),
  ]);
  const messages = (messageData ?? []) as MessageRow[];
  const deliverables = (deliverableData ?? []) as DeliverableRow[];
  const latestDeliverable = latestBy(deliverables);

  const paymentByProposal = new Map(payments.map((p) => [p.proposal_id, p]));
  const reviewByTask = new Map(reviews.map((r) => [r.task_id, r]));
  const myProposalByTask = new Map(proposals.map((p) => [p.task_id, p]));

  const myProposals: AdvisorProposal[] = proposals.map((p) => {
    const task = known.get(p.task_id) ?? null;
    return { ...p, task, outcome: outcomeFor(p, task ?? undefined, paymentByProposal.get(p.id)) };
  });

  const now = Date.now();
  const projects: AdvisorProject[] = proposals
    .filter((p) => p.status === "accepted" && known.has(p.task_id))
    .map((p) => {
      const task = known.get(p.task_id)!;
      return {
        ...task,
        price: p.price,
        proposalDate: p.created_at,
        review: reviewByTask.get(task.id) ?? null,
        daysLeft: daysUntil(task.due_date, now),
        studentName: names.get(task.student_id) ?? null,
        latestDeliverable: latestDeliverable.get(task.id) ?? null,
        payment: paymentByProposal.get(p.id) ?? null,
      };
    });

  const opportunities: Opportunity[] = openTasks.map((t) => ({ ...t, myProposal: myProposalByTask.get(t.id) ?? null }));
  const available = opportunities.filter((o) => !o.myProposal);

  const active = projects.filter((p) => p.status === "assigned");
  const completed = projects.filter((p) => p.status === "completed");

  const metrics = {
    available: Math.max(0, (openCountRes.count ?? openTasks.length) - opportunities.filter((o) => o.myProposal).length),
    sent: proposals.length,
    waiting: myProposals.filter((p) => p.outcome.key === "waiting" || p.outcome.key === "paying").length,
    accepted: proposals.filter((p) => p.status === "accepted").length,
    active: active.length,
    dueSoon: active.filter((p) => p.daysLeft !== null && p.daysLeft <= 3).length,
    completed: completed.length,
  };

  const subjectOf = (taskId: string) => known.get(taskId)?.subject ?? "Solicitud";
  const events: FeedEvent[] = [
    ...available.slice(0, 15).map<FeedEvent>((t) => ({
      id: `o-${t.id}`,
      kind: "task",
      title: "Nueva solicitud disponible",
      detail: `${t.subject}${t.budget ? ` · ${formatMoney(t.budget)}` : ""}`,
      href: `/tasks/${t.id}`,
      at: t.created_at,
      tone: "open",
    })),
    ...proposals.map<FeedEvent>((p) => ({
      id: `p-${p.id}`,
      kind: "proposal",
      title: "Enviaste una propuesta",
      detail: `${subjectOf(p.task_id)} · ${formatMoney(p.price)}`,
      href: `/tasks/${p.task_id}`,
      at: p.created_at,
      tone: "muted",
    })),
    ...payments.map<FeedEvent>((p) => ({
      id: `pay-${p.id}`,
      kind: "payment",
      title:
        p.status === "approved"
          ? "Tu propuesta fue aceptada"
          : p.status === "rejected"
            ? "Pago del estudiante rechazado"
            : "Un estudiante eligió tu propuesta",
      detail:
        p.status === "pending_review" || p.status === "processing"
          ? `${subjectOf(p.task_id)} · pago en proceso`
          : subjectOf(p.task_id),
      href: `/tasks/${p.task_id}`,
      at: p.created_at,
      tone: p.status === "approved" ? "done" : p.status === "rejected" ? "alert" : "pending",
    })),
    ...messages.map<FeedEvent>((m) => ({
      id: `m-${m.id}`,
      kind: "message",
      title: names.get(m.sender_id) ? `Mensaje de ${names.get(m.sender_id)}` : "Mensaje del estudiante",
      detail: m.content.length > 80 ? `${m.content.slice(0, 80)}…` : m.content,
      href: `/tasks/${m.task_id}#mensajes`,
      at: m.created_at,
      tone: "progress",
    })),
    ...deliverables
      .filter((d) => d.status !== "submitted")
      .map<FeedEvent>((d) => ({
        id: `d-${d.id}`,
        kind: "delivery",
        title: d.status === "approved" ? `El estudiante aprobó tu entrega` : `El estudiante pidió cambios (versión ${d.version})`,
        detail: subjectOf(d.task_id),
        href: `/tasks/${d.task_id}#entregas`,
        at: d.reviewed_at ?? d.created_at,
        tone: d.status === "approved" ? "done" : "alert",
      })),
    ...payments
      .filter((p) => p.payout_at)
      .map<FeedEvent>((p) => ({
        id: `po-${p.id}`,
        kind: "payment",
        title: `Te pagamos ${formatMoney(p.payout_amount ?? p.amount)}`,
        detail: subjectOf(p.task_id),
        href: `/tasks/${p.task_id}`,
        at: p.payout_at!,
        tone: "done",
      })),
    ...reviews.map<FeedEvent>((r) => ({
      id: `r-${r.task_id}`,
      kind: "review",
      title: `Recibiste una calificación de ${r.rating}/5`,
      detail: subjectOf(r.task_id),
      href: `/tasks/${r.task_id}`,
      at: r.created_at,
      tone: "done",
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const profile = (profileRes.data ?? null) as AdvisorProfileRow | null;
  const settings = settingsRes.data as { whatsapp_phone: string | null; notify_new_tasks: boolean } | null;

  return {
    myProposals,
    projects,
    opportunities,
    metrics,
    events,
    messages,
    acceptedTaskIds,
    profile,
    settings,
    reviewCount: reviews.length,
    failed: Boolean(proposalsRes.error || openRes.error),
  };
});
