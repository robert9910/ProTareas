"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isProposalNoticeConfigured, normalizePhone, sendWhatsAppTemplate } from "@/lib/whatsapp";
import { createClient } from "@/lib/supabase/server";
import { isExpired } from "@/lib/tasks";

export type ProposalResult = { ok: true } | { ok: false; error: string };

// Envío de propuestas validado en el servidor (antes se insertaba
// directo desde el navegador). Se usa la sesión del asesor, así que la
// RLS existente se sigue aplicando además de estas comprobaciones.
export async function submitProposal(taskId: string, price: number, message: string): Promise<ProposalResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };

  if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) {
    return { ok: false, error: "Escribe un precio válido mayor a 0." };
  }
  const text = message.trim();
  if (text.length > 2000) return { ok: false, error: "El mensaje es demasiado largo (máximo 2000 caracteres)." };

  const [{ data: profile }, { data: task }, { data: advisorProfile }] = await Promise.all([
    supabase.from("users").select("role").eq("id", user.id).single(),
    supabase.from("tasks").select("id, status, student_id, due_date, subject").eq("id", taskId).single(),
    supabase.from("advisor_profiles").select("subjects, bio").eq("user_id", user.id).maybeSingle(),
  ]);

  if (profile?.role !== "advisor") return { ok: false, error: "Solo los asesores pueden enviar propuestas." };
  if (!task) return { ok: false, error: "Esta solicitud ya no existe." };
  if (task.student_id === user.id) return { ok: false, error: "No puedes enviar una propuesta a tu propia solicitud." };
  if (task.status !== "open") return { ok: false, error: "Esta solicitud ya no admite propuestas." };
  if (isExpired(task)) return { ok: false, error: "La fecha límite de esta solicitud ya pasó; ya no admite propuestas." };
  if (!profileReady(advisorProfile)) {
    return { ok: false, error: PROFILE_REQUIRED_ERROR };
  }

  const { error } = await supabase.from("proposals").insert({
    task_id: taskId,
    advisor_id: user.id,
    price: Math.round(price * 100) / 100,
    message: text || null,
  });

  if (error) {
    // 23505 = unique (task_id, advisor_id)
    if (error.code === "23505") return { ok: false, error: "Ya enviaste una propuesta para esta solicitud." };
    return { ok: false, error: "No pudimos enviar tu propuesta. Inténtalo de nuevo." };
  }

  // Aviso por WhatsApp al estudiante (si lo activó y la plantilla existe).
  if (isProposalNoticeConfigured()) {
    const studentId = task.student_id;
    const subject = task.subject;
    after(async () => {
      const admin = createAdminClient();
      const { data: s } = await admin
        .from("notification_settings")
        .select("whatsapp_phone, notify_proposals")
        .eq("user_id", studentId)
        .maybeSingle();
      const phone = s?.notify_proposals ? normalizePhone(s.whatsapp_phone) : null;
      if (!phone) return;
      const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.protareas.com").replace(/\/$/, "");
      const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
      await sendWhatsAppTemplate(
        phone,
        [subject, money.format(price), `${siteUrl}/tasks/${taskId}#propuestas`],
        process.env.WHATSAPP_PROPOSAL_TEMPLATE_NAME
      ).catch((e) => console.error("[whatsapp] aviso de propuesta", e));
    });
  }

  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

const PROFILE_REQUIRED_ERROR =
  "Completa tu perfil antes de enviar propuestas: al menos una materia y una descripción de 30 caracteres. Así los estudiantes saben por qué elegirte.";

function profileReady(p: { subjects: string[] | null; bio: string | null } | null) {
  return Boolean(p && (p.subjects?.length ?? 0) > 0 && (p.bio ?? "").trim().length >= 30);
}

// Editar una propuesta pendiente (precio y mensaje). La RLS (0012) solo
// deja tocar esas columnas, y no mientras el estudiante la está pagando.
export async function editProposal(proposalId: string, price: number, message: string): Promise<ProposalResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
  if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) return { ok: false, error: "Escribe un precio válido mayor a 0." };
  const text = message.trim();
  if (text.length > 2000) return { ok: false, error: "El mensaje es demasiado largo (máximo 2000 caracteres)." };

  const { data: proposal } = await supabase
    .from("proposals")
    .select("id, task_id, advisor_id, status")
    .eq("id", proposalId)
    .maybeSingle();
  if (!proposal || proposal.advisor_id !== user.id) return { ok: false, error: "No encontramos tu propuesta." };
  if (proposal.status !== "pending") return { ok: false, error: "Solo puedes editar propuestas pendientes." };
  const { data: inFlight } = await supabase
    .from("payments")
    .select("id")
    .eq("proposal_id", proposalId)
    .in("status", ["pending_review", "processing", "approved"])
    .limit(1);
  if (inFlight?.length) return { ok: false, error: "El estudiante ya está pagando esta propuesta; ya no se puede cambiar." };

  const { data: updated } = await supabase
    .from("proposals")
    .update({ price: Math.round(price * 100) / 100, message: text || null })
    .eq("id", proposalId)
    .eq("status", "pending")
    .select("id");
  if (!updated?.length) return { ok: false, error: "No pudimos guardar los cambios. Inténtalo de nuevo." };

  revalidatePath(`/tasks/${proposal.task_id}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

// Retirar una propuesta pendiente sin pagos registrados (RLS 0012).
export async function withdrawProposal(proposalId: string): Promise<ProposalResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };

  const { data: proposal } = await supabase
    .from("proposals")
    .select("id, task_id, advisor_id, status")
    .eq("id", proposalId)
    .maybeSingle();
  if (!proposal || proposal.advisor_id !== user.id) return { ok: false, error: "No encontramos tu propuesta." };
  if (proposal.status !== "pending") return { ok: false, error: "Solo puedes retirar propuestas pendientes." };
  const { data: payments } = await supabase.from("payments").select("id").eq("proposal_id", proposalId).limit(1);
  if (payments?.length) return { ok: false, error: "El estudiante ya intentó pagar esta propuesta; escríbele por el chat." };

  const { data: deleted } = await supabase.from("proposals").delete().eq("id", proposalId).eq("status", "pending").select("id");
  if (!deleted?.length) return { ok: false, error: "No pudimos retirar la propuesta. Inténtalo de nuevo." };

  revalidatePath(`/tasks/${proposal.task_id}`);
  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  return { ok: true };
}

// El estudiante cancela su solicitud mientras siga abierta. Se usa su
// sesión: la RLS (0010) solo permite open → cancelled en tareas propias.
export async function cancelTask(taskId: string): Promise<ProposalResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };

  const [{ data: task }, { data: inFlight }] = await Promise.all([
    supabase.from("tasks").select("id, status, student_id").eq("id", taskId).single(),
    supabase.from("payments").select("id").eq("task_id", taskId).in("status", ["pending_review", "processing"]).limit(1),
  ]);
  if (!task || task.student_id !== user.id) return { ok: false, error: "Solo quien publicó la solicitud puede cancelarla." };
  if (task.status !== "open") return { ok: false, error: "Solo se pueden cancelar solicitudes que siguen abiertas." };
  if (inFlight?.length) return { ok: false, error: "Tienes un pago en revisión o en proceso; espera a que se resuelva." };

  const { data: updated } = await supabase
    .from("tasks")
    .update({ status: "cancelled" })
    .eq("id", taskId)
    .eq("status", "open")
    .select("id");
  if (!updated?.length) return { ok: false, error: "No pudimos cancelar la solicitud. Inténtalo de nuevo." };

  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  return { ok: true };
}
