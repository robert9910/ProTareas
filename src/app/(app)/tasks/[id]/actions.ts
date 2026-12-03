"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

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
    supabase.from("tasks").select("id, status, student_id").eq("id", taskId).single(),
  ]);

  if (profile?.role !== "advisor") return { ok: false, error: "Solo los asesores pueden enviar propuestas." };
  if (!task) return { ok: false, error: "Esta solicitud ya no existe." };
  if (task.student_id === user.id) return { ok: false, error: "No puedes enviar una propuesta a tu propia solicitud." };
  if (task.status !== "open") return { ok: false, error: "Esta solicitud ya no admite propuestas." };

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
