import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";
import { MercadoPagoError, refundPayment } from "@/lib/mercadopago";

// Devolución hecha por el admin. Mercado Pago: se reembolsa por su API.
// Transferencia: el admin devuelve el dinero por fuera y aquí solo se marca.
// Si el proyecto seguía en curso, se cancela.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("payments")
    .select("id, task_id, status, provider, mp_payment_id")
    .eq("id", id)
    .maybeSingle();
  if (!payment || payment.status !== "approved") {
    return NextResponse.json({ error: "Solo se pueden devolver pagos aprobados." }, { status: 409 });
  }

  if (payment.provider === "mercadopago") {
    if (!payment.mp_payment_id) {
      return NextResponse.json({ error: "Este pago no tiene folio de Mercado Pago." }, { status: 409 });
    }
    try {
      await refundPayment(payment.mp_payment_id);
    } catch (e) {
      const msg = e instanceof MercadoPagoError ? e.message : "Error desconocido";
      console.error("refund", payment.id, msg);
      return NextResponse.json(
        { error: "Mercado Pago no aceptó la devolución. Revisa el pago en tu panel de Mercado Pago." },
        { status: 502 }
      );
    }
  }

  const { data: updated } = await admin
    .from("payments")
    .update({ status: "refunded" })
    .eq("id", payment.id)
    .eq("status", "approved")
    .select("id");
  if (!updated?.length) return NextResponse.json({ error: "Este pago ya fue devuelto." }, { status: 409 });

  await admin.from("tasks").update({ status: "cancelled" }).eq("id", payment.task_id).eq("status", "assigned");

  return NextResponse.json({ ok: true });
}
