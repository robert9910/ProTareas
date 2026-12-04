"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";
import { CONTACT_EMAIL } from "@/lib/contact";

type Result = { ok: true } | { ok: false; error: string };

// Eliminar la cuenta. Se borra el usuario de Auth (en cascada: perfil,
// solicitudes, propuestas, mensajes, avisos) y sus archivos de solicitud.
// Si hay pagos o proyectos en curso no se borra: esos registros se deben
// conservar, así que se pide escribir a soporte.
export async function deleteAccount(confirmation: string): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
  if (isAdminEmail(user.email)) return { ok: false, error: "La cuenta de administración no se puede eliminar desde aquí." };
  if (confirmation.trim().toUpperCase() !== "ELIMINAR") return { ok: false, error: "Escribe ELIMINAR para confirmar." };

  const admin = createAdminClient();
  const [{ count: payments }, { count: activeTasks }, { count: accepted }] = await Promise.all([
    admin.from("payments").select("id", { count: "exact", head: true }).or(`student_id.eq.${user.id},advisor_id.eq.${user.id}`),
    admin.from("tasks").select("id", { count: "exact", head: true }).eq("student_id", user.id).in("status", ["assigned", "completed"]),
    admin.from("proposals").select("id", { count: "exact", head: true }).eq("advisor_id", user.id).eq("status", "accepted"),
  ]);
  if ((payments ?? 0) + (activeTasks ?? 0) + (accepted ?? 0) > 0) {
    return {
      ok: false,
      error: `Tu cuenta tiene pagos o proyectos registrados que debemos conservar. Escríbenos a ${CONTACT_EMAIL} y la eliminamos dejando solo lo que exige la ley.`,
    };
  }

  // Archivos de sus solicitudes: {user_id}/{task_id}/{archivo}
  const { data: folders } = await admin.storage.from("task-files").list(user.id, { limit: 1000 });
  for (const f of folders ?? []) {
    const { data: files } = await admin.storage.from("task-files").list(`${user.id}/${f.name}`, { limit: 1000 });
    const paths = (files ?? []).map((x) => `${user.id}/${f.name}/${x.name}`);
    if (paths.length) await admin.storage.from("task-files").remove(paths);
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { ok: false, error: "No pudimos eliminar tu cuenta. Inténtalo de nuevo o escríbenos." };

  await supabase.auth.signOut().catch(() => {});
  return { ok: true };
}
