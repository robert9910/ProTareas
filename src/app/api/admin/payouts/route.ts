import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";

// Registra que el admin ya le pagó al asesor (por transferencia, fuera de la
// app). Solo para pagos aprobados de proyectos cerrados y una sola vez.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const paymentId = String(body?.paymentId ?? "");
  const amount = Math.round(Number(body?.amount) * 100) / 100;
  const note = String(body?.note ?? "").trim();
  if (!paymentId) return NextResponse.json({ error: "Pago no válido" }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Escribe el monto que le pagaste al asesor." }, { status: 400 });
  }
  if (note.length > 500) return NextResponse.json({ error: "La nota puede tener hasta 500 caracteres." }, { status: 400 });

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("payments")
    .select("id, task_id, amount, status, payout_at")
    .eq("id", paymentId)
    .maybeSingle();
  if (!payment || payment.status !== "approved") {
    return NextResponse.json({ error: "Solo se puede pagar al asesor de un cobro aprobado." }, { status: 409 });
  }
  if (payment.payout_at) return NextResponse.json({ error: "Este pago al asesor ya estaba registrado." }, { status: 409 });
  if (amount > Number(payment.amount)) {
    return NextResponse.json({ error: "El monto no puede ser mayor a lo que pagó el estudiante." }, { status: 400 });
  }

  const { data: task } = await admin.from("tasks").select("status").eq("id", payment.task_id).single();
  if (task?.status !== "completed") {
    return NextResponse.json({ error: "El proyecto aún no está cerrado por el estudiante." }, { status: 409 });
  }

  const { data: updated } = await admin
    .from("payments")
    .update({ payout_amount: amount, payout_at: new Date().toISOString(), payout_note: note || null })
    .eq("id", payment.id)
    .eq("status", "approved")
    .is("payout_at", null)
    .select("id");
  if (!updated?.length) return NextResponse.json({ error: "Este pago al asesor ya estaba registrado." }, { status: 409 });

  return NextResponse.json({ ok: true });
}
