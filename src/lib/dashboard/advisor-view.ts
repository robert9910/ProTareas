import type { OpportunityCard } from "@/components/dashboard/OpportunityBoard";
import type { ProposalItem } from "@/components/dashboard/MyProposals";
import type { AdvisorProposal, Opportunity } from "./advisor";
import { daysUntil, dueLabel, formatDate, formatMoney, timeAgo } from "./format";

// Convierte filas a props planas y ya formateadas para componentes
// cliente (fechas calculadas en el servidor: sin desajustes de hidratación).

export function toOpportunityCards(list: Opportunity[]): OpportunityCard[] {
  const now = Date.now();
  return list.map((o) => ({
    id: o.id,
    subject: o.subject,
    description: o.description,
    budget: o.budget === null ? null : Number(o.budget),
    budgetLabel: formatMoney(o.budget),
    dueLabel: dueLabel(o.due_date, now),
    daysLeft: daysUntil(o.due_date, now),
    publishedAgo: timeAgo(o.created_at, now),
    createdAt: o.created_at,
    hasFile: Boolean(o.file_url),
    proposedLabel: o.myProposal ? formatMoney(o.myProposal.price) : null,
  }));
}

export function toProposalItems(list: AdvisorProposal[]): ProposalItem[] {
  return list.map((p) => ({
    id: p.id,
    taskId: p.task_id,
    subject: p.task?.subject ?? "Solicitud",
    priceLabel: formatMoney(p.price) ?? "",
    sentLabel: formatDate(p.created_at) ?? "",
    outcomeKey: p.outcome.key,
    outcomeLabel: p.outcome.label,
    outcomeDetail: p.outcome.detail,
    tone: p.outcome.tone,
  }));
}
