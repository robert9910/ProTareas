"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DeliverableFile } from "@/lib/dashboard/types";

// Entregas: el cliente sube los archivos directo a Storage (la policy del
// bucket solo deja al asesor aceptado de una tarea asignada) y luego llama
// a estas acciones. Las filas de `deliverables` y el cierre de la tarea los
// escribe el servidor con la service role, después de validar la sesión.

type Result = { ok: true } | { ok: false; error: string };

const MAX_FILES = 5;
const MAX_SIZE = 50 * 1024 * 1024;

export async function submitDeliverable(taskId: string, note: string, files: DeliverableFile[]): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };

  const cleanNote = (note ?? "").trim();
  if (cleanNote.length > 2000) return { ok: false, error: "El mensaje puede tener hasta 2000 caracteres." };
  if (!Array.isArray(files) || files.length === 0) return { ok: false, error: "Adjunta al menos un archivo." };
  if (files.length > MAX_FILES) return { ok: false, error: `Puedes adjuntar hasta ${MAX_FILES} archivos por entrega.` };

  const admin = createAdminClient();
  const [{ data: task }, { data: proposal }] = await Promise.all([
    admin.from("tasks").select("id, status, student_id").eq("id", taskId).maybeSingle(),
    admin
      .from("proposals")
      .select("id")
      .eq("task_id", taskId)
      .eq("advisor_id", user.id)
      .eq("status", "accepted")
      .maybeSingle(),
  ]);
  if (!task || !proposal) return { ok: false, error: "Solo el asesor asignado puede subir entregas." };
  if (task.status !== "assigned") return { ok: false, error: "Este proyecto ya no recibe entregas." };

  const { data: last } = await admin
    .from("deliverables")
    .select("version, status")
    .eq("task_id", taskId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (last?.status === "submitted") {
    return { ok: false, error: "Ya hay una entrega esperando la revisión del estudiante." };
  }

  // Cada archivo debe existir en la carpeta de esta tarea.
  const checked: DeliverableFile[] = [];
  for (const f of files) {
    const path = String(f?.path ?? "");
    const parts = path.split("/");
    if (parts.length !== 3 || parts[0] !== taskId || parts.some((p) => !p || p === "." || p === "..")) {
      return { ok: false, error: "Uno de los archivos no es válido." };
    }
    const { data: listed } = await admin.storage.from("deliverables").list(`${parts[0]}/${parts[1]}`, { search: parts[2] });
    const obj = listed?.find((o) => o.name === parts[2]);
    if (!obj) return { ok: false, error: "No encontramos uno de los archivos. Vuelve a subirlo." };
    const size = Number((obj.metadata as { size?: number } | null)?.size ?? f.size ?? 0);
    if (size > MAX_SIZE) return { ok: false, error: "Cada archivo puede pesar hasta 50 MB." };
    checked.push({ path, name: String(f.name ?? parts[2]).slice(0, 200), size });
  }

  const { error } = await admin.from("deliverables").insert({
    task_id: taskId,
    advisor_id: user.id,
    version: (last?.version ?? 0) + 1,
    note: cleanNote || null,
    files: checked,
  });
  if (error) {
    // 23505: dos envíos simultáneos con la misma versión.
    return { ok: false, error: error.code === "23505" ? "Esta entrega ya se envió." : "No pudimos registrar la entrega. Inténtalo de nuevo." };
  }

  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function reviewDeliverable(
  deliverableId: string,
  decision: "approve" | "changes",
  feedback: string
): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
  if (decision !== "approve" && decision !== "changes") return { ok: false, error: "Acción no válida." };

  const cleanFeedback = (feedback ?? "").trim();
  if (decision === "changes" && cleanFeedback.length < 5) {
    return { ok: false, error: "Cuéntale a tu asesor qué cambios necesitas." };
  }
  if (cleanFeedback.length > 2000) return { ok: false, error: "El comentario puede tener hasta 2000 caracteres." };

  const admin = createAdminClient();
  const { data: deliverable } = await admin
    .from("deliverables")
    .select("id, task_id, version, status")
    .eq("id", deliverableId)
    .maybeSingle();
  if (!deliverable) return { ok: false, error: "No encontramos esta entrega." };

  const { data: task } = await admin.from("tasks").select("id, status, student_id").eq("id", deliverable.task_id).single();
  if (!task || task.student_id !== user.id) return { ok: false, error: "Solo el estudiante del proyecto puede revisar la entrega." };
  if (task.status !== "assigned") return { ok: false, error: "Este proyecto ya está cerrado." };

  // Actualización condicional: si dos clics llegan a la vez, solo uno pasa.
  const { data: updated } = await admin
    .from("deliverables")
    .update({
      status: decision === "approve" ? "approved" : "changes_requested",
      feedback: cleanFeedback || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", deliverable.id)
    .eq("status", "submitted")
    .select("id");
  if (!updated?.length) return { ok: false, error: "Esta entrega ya fue revisada." };

  if (decision === "approve") {
    await admin.from("tasks").update({ status: "completed" }).eq("id", task.id).eq("status", "assigned");
  }

  revalidatePath(`/tasks/${task.id}`);
  revalidatePath("/dashboard");
  return { ok: true };
}
