import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Descarga de "mis datos" (derechos ARCO). Usa la sesión del usuario, así
// que la RLS limita todo a lo que ya puede ver dentro de la app.
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const uid = user.id;
  const [profile, settings, advisorProfile, tasks, proposals, payments, reviews, messages, deliverables] = await Promise.all([
    supabase.from("users").select("*").eq("id", uid).maybeSingle(),
    supabase.from("notification_settings").select("*").eq("user_id", uid).maybeSingle(),
    supabase.from("advisor_profiles").select("*").eq("user_id", uid).maybeSingle(),
    supabase.from("tasks").select("*").eq("student_id", uid),
    supabase.from("proposals").select("*"),
    supabase.from("payments").select("id, task_id, proposal_id, amount, status, provider, created_at, paid_at, payout_amount, payout_at"),
    supabase.from("reviews").select("*").or(`student_id.eq.${uid},advisor_id.eq.${uid}`),
    supabase.from("messages").select("task_id, sender_id, content, created_at").eq("sender_id", uid),
    supabase.from("deliverables").select("task_id, version, note, files, status, feedback, created_at, reviewed_at"),
  ]);

  const body = {
    exportado: new Date().toISOString(),
    cuenta: {
      id: uid,
      correo: user.email,
      nombre: user.user_metadata?.full_name ?? null,
      creada: user.created_at,
      perfil: profile.data,
    },
    avisos: settings.data,
    perfil_asesor: advisorProfile.data,
    solicitudes: tasks.data ?? [],
    propuestas: proposals.data ?? [],
    pagos: payments.data ?? [],
    calificaciones: reviews.data ?? [],
    mensajes_enviados: messages.data ?? [],
    entregas: deliverables.data ?? [],
  };

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="mis-datos-protareas.json"`,
      "Cache-Control": "no-store",
    },
  });
}
