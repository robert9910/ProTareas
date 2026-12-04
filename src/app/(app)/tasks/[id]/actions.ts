"use server";

import { revalidatePath } from "next/cache";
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

  const [{ data: profile }, { data: task }] = await Promise.all([
    supabase.from("users").select("role").eq("id", user.id).single(),
    supabase.from("tasks").select("id, status, student_id, due_date").eq("id", taskId).single(),
  ]);

  if (profile?.role !== "advisor") return { ok: false, error: "Solo los asesores pueden enviar propuestas." };
  if (!task) return { ok: false, error: "Esta solicitud ya no existe." };
  if (task.student_id === user.id) return { ok: false, error: "No puedes enviar una propuesta a tu propia solicitud." };
  if (task.status !== "open") return { ok: false, error: "Esta solicitud ya no admite propuestas." };
  if (isExpired(task)) return { ok: false, error: "La fecha límite de esta solicitud ya pasó; ya no admite propuestas." };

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

  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/dashboard");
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
