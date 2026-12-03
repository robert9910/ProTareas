import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPayment, refundPayment } from "@/lib/mercadopago";

export type AcceptResult = "accepted" | "already" | "conflict";

/** Acepta la propuesta pagada, asigna la tarea y rechaza las demás (transacción en la BD). */
export async function acceptPaidProposal(admin: SupabaseClient, proposalId: string): Promise<AcceptResult> {
  const { data, error } = await admin.rpc("accept_paid_proposal", { p_proposal_id: proposalId });
  if (error) throw error;
  return data as AcceptResult;
}

/** Hay un pago en curso (comprobante en revisión o pago de Mercado Pago sin acreditar) en otra propuesta. */
export async function otherPaymentInFlight(admin: SupabaseClient, taskId: string, proposalId: string) {
  const { data } = await admin
    .from("payments")
    .select("id, status")
    .eq("task_id", taskId)
    .in("status", ["pending_review", "processing"])
    .neq("proposal_id", proposalId)
    .limit(1);
  return data?.[0] ?? null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SyncOutcome =
  | { kind: "ignored"; reason: string }
  | { kind: "approved"; taskId: string }
  | { kind: "processing"; taskId: string }
  | { kind: "rejected"; taskId: string }
  | { kind: "refunded"; taskId: string; reason: string };

/**
 * Sincroniza un pago de Mercado Pago con la base. Siempre consulta el pago
 * a la API de Mercado Pago (fuente de verdad), así que se puede llamar con
 * cualquier id recibido de fuera: un id falso o de otra cuenta no existe
 * para nuestro Access Token. Es idempotente: el webhook y la página de
 * retorno pueden llamarla a la vez o varias veces.
 */
export async function syncMercadoPagoPayment(mpPaymentId: string): Promise<SyncOutcome> {
  if (!/^\d+$/.test(mpPaymentId)) return { kind: "ignored", reason: "id inválido" };

  const mp = await getPayment(mpPaymentId);
  const proposalId = mp.external_reference;
  if (!proposalId || !UUID.test(proposalId)) return { kind: "ignored", reason: "sin referencia de ProTareas" };

  const admin = createAdminClient();
  const { data: proposal } = await admin
    .from("proposals")
    .select("id, task_id, advisor_id, price, status")
    .eq("id", proposalId)
    .maybeSingle();
  if (!proposal) return { kind: "ignored", reason: "propuesta no encontrada" };

  const { data: task } = await admin.from("tasks").select("id, student_id").eq("id", proposal.task_id).single();
  if (!task) return { kind: "ignored", reason: "tarea no encontrada" };

  const { data: existing } = await admin
    .from("payments")
    .select("id, status, mp_payment_id")
    .eq("proposal_id", proposal.id)
    .maybeSingle();

  const id = String(mp.id);
  const sameMp = existing?.mp_payment_id === id;
  const mpStatus = [mp.status, mp.status_detail].filter(Boolean).join("/");

  async function save(status: string, extra: Record<string, unknown> = {}) {
    const row = {
      task_id: task!.id,
      proposal_id: proposal!.id,
      student_id: task!.student_id,
      advisor_id: proposal!.advisor_id,
      amount: mp.transaction_amount,
      provider: "mercadopago",
      mp_payment_id: id,
      mp_status: mpStatus,
      status,
      ...extra,
    };
    const { error } = await admin.from("payments").upsert(row, { onConflict: "proposal_id" });
    if (error) throw error;
  }

  async function refund(reason: string): Promise<SyncOutcome> {
    await refundPayment(id);
    // No pisamos un pago ya aprobado de esta misma propuesta con otro id.
    if (existing?.status !== "approved" || sameMp) await save("refunded");
    console.warn(`[mercadopago] pago ${id} devuelto: ${reason}`);
    return { kind: "refunded", taskId: task!.id, reason };
  }

  // Ya cerrado: solo se reconoce el aviso. Un segundo pago aprobado para
  // la misma propuesta (pagó dos veces) se devuelve.
  if (existing?.status === "approved" || existing?.status === "refunded") {
    if (!sameMp && mp.status === "approved") return refund("pago duplicado de la misma propuesta");
    if (sameMp && (mp.status === "refunded" || mp.status === "charged_back") && existing.status === "approved") {
      console.warn(`[mercadopago] pago ${id} aprobado y luego ${mp.status}: revisar manualmente`);
    }
    return { kind: "ignored", reason: "pago ya cerrado" };
  }

  switch (mp.status) {
    case "approved": {
      if (mp.currency_id !== "MXN" || mp.transaction_amount + 0.009 < Number(proposal.price)) {
        return refund("monto o moneda no coinciden con la propuesta");
      }
      const result = await acceptPaidProposal(admin, proposal.id);
      if (result === "conflict") return refund("la solicitud ya no estaba disponible para esta propuesta");
      await save("approved", { paid_at: mp.date_approved ?? new Date().toISOString() });
      return { kind: "approved", taskId: task.id };
    }
    case "pending":
    case "in_process":
    case "authorized":
      // Un comprobante manual en revisión tiene prioridad sobre un intento sin acreditar.
      if (existing?.status === "pending_review") return { kind: "ignored", reason: "comprobante manual en revisión" };
      await save("processing");
      return { kind: "processing", taskId: task.id };
    case "rejected":
    case "cancelled":
    case "refunded":
    case "charged_back":
      // Un aviso viejo de otro intento no debe pisar el estado actual.
      if (existing && !sameMp && existing.status !== "rejected") return { kind: "ignored", reason: "aviso de un intento anterior" };
      await save(mp.status === "refunded" || mp.status === "charged_back" ? "refunded" : "rejected");
      return { kind: "rejected", taskId: task.id };
    default:
      return { kind: "ignored", reason: `estado ${mp.status}` };
  }
}

