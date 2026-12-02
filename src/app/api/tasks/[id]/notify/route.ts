import { NextResponse, after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isWhatsAppConfigured, normalizePhone, sendWhatsAppTemplate } from "@/lib/whatsapp";

// Da tiempo a enviar los mensajes después de responder (Vercel).
export const maxDuration = 60;

// Solo se notifica una tarea recién creada, una sola vez, y cada
// estudiante puede disparar como máximo MAX_PER_HOUR avisos por hora
// (para que nadie pueda llenar de mensajes a los asesores).
const MAX_TASK_AGE_MS = 15 * 60 * 1000;
const MAX_PER_HOUR = 5;
const BATCH_SIZE = 10;

const moneyFormat = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const dateFormat = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "long",
  timeZone: "UTC", // due_date se guarda como fecha sin hora
});

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { data: task } = await supabase
    .from("tasks")
    .select("id, student_id, subject, budget, due_date, status, created_at")
    .eq("id", id)
    .single();

  if (!task || task.student_id !== user.id || task.status !== "open") {
    return NextResponse.json({ error: "Tarea no valida" }, { status: 404 });
  }

  if (Date.now() - new Date(task.created_at).getTime() > MAX_TASK_AGE_MS) {
    return NextResponse.json({ error: "La tarea ya no es nueva" }, { status: 409 });
  }

  const admin = createAdminClient();

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("task_notifications")
    .select("task_id", { count: "exact", head: true })
    .eq("student_id", user.id)
    .gte("created_at", oneHourAgo);

  if ((count ?? 0) >= MAX_PER_HOUR) {
    return NextResponse.json({ error: "Demasiadas tareas en poco tiempo" }, { status: 429 });
  }

  // La llave primaria evita notificar dos veces la misma tarea.
  const { error: insertError } = await admin
    .from("task_notifications")
    .insert({ task_id: task.id, student_id: user.id });

  if (insertError) {
    if (insertError.code === "23505") {
      return NextResponse.json({ ok: true, alreadyNotified: true });
    }
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  if (!isWhatsAppConfigured()) {
    console.warn("[whatsapp] Faltan variables WHATSAPP_*: no se envió el aviso de la tarea", task.id);
    return NextResponse.json({ ok: true, sent: false });
  }

  // Responde de inmediato al estudiante; los mensajes salen después.
  after(async () => {
    const recipients = new Set<string>();

    for (const raw of (process.env.ADMIN_WHATSAPP_PHONES ?? "").split(",")) {
      const phone = normalizePhone(raw);
      if (phone) recipients.add(phone);
    }

    const { data: advisors } = await admin.from("users").select("id").eq("role", "advisor");
    const advisorIds = (advisors ?? []).map((a) => a.id).filter((advisorId) => advisorId !== user.id);

    if (advisorIds.length > 0) {
      const { data: settings } = await admin
        .from("notification_settings")
        .select("whatsapp_phone")
        .in("user_id", advisorIds)
        .eq("notify_new_tasks", true)
        .not("whatsapp_phone", "is", null);

      for (const s of settings ?? []) {
        const phone = normalizePhone(s.whatsapp_phone);
        if (phone) recipients.add(phone);
      }
    }

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.protareas.com").replace(/\/$/, "");
    const templateParams = [
      task.subject,
      task.budget != null ? moneyFormat.format(Number(task.budget)) : "A convenir",
      task.due_date ? dateFormat.format(new Date(task.due_date)) : "Sin fecha",
      `${siteUrl}/tasks/${task.id}`,
    ];

    const list = [...recipients];
    let sent = 0;

    for (let i = 0; i < list.length; i += BATCH_SIZE) {
      const results = await Promise.allSettled(
        list.slice(i, i + BATCH_SIZE).map((to) => sendWhatsAppTemplate(to, templateParams))
      );
      for (const r of results) {
        if (r.status === "fulfilled") sent++;
        else console.error("[whatsapp]", r.reason);
      }
    }

    await admin.from("task_notifications").update({ recipients: sent }).eq("task_id", task.id);
  });

  return NextResponse.json({ ok: true, sent: true });
}
