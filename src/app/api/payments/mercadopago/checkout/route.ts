import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPreference, mercadoPagoEnabled, MercadoPagoError } from "@/lib/mercadopago";
import { otherPaymentInFlight } from "@/lib/payments";

// Crea una preferencia de Checkout Pro para la propuesta elegida y
// devuelve la URL de pago. Aquí no se escribe nada en payments: la fila
// la crea el webhook (o el retorno) cuando Mercado Pago reporta un pago
// real, así un checkout abandonado no deja rastros ni bloquea la tarea.
export async function POST(request: Request) {
  if (!mercadoPagoEnabled()) {
    return NextResponse.json({ error: "El pago con Mercado Pago no está disponible por ahora." }, { status: 503 });
  }

  const { proposalId } = await request.json().catch(() => ({}));
  if (typeof proposalId !== "string") {
    return NextResponse.json({ error: "Faltan datos" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Tu sesión expiró. Vuelve a iniciar sesión." }, { status: 401 });
  }

  const { data: proposal } = await supabase
    .from("proposals")
    .select("id, task_id, price, status")
    .eq("id", proposalId)
    .single();
  if (!proposal || proposal.status !== "pending") {
    return NextResponse.json({ error: "Esta propuesta ya no está disponible." }, { status: 404 });
  }

  const { data: task } = await supabase
    .from("tasks")
    .select("id, subject, status, student_id")
    .eq("id", proposal.task_id)
    .single();
  if (!task || task.student_id !== user.id || task.status !== "open") {
    return NextResponse.json({ error: "Esta solicitud ya no acepta pagos." }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: current } = await admin
    .from("payments")
    .select("status")
    .eq("proposal_id", proposal.id)
    .maybeSingle();
  if (current?.status === "approved") {
    return NextResponse.json({ error: "Esta propuesta ya está pagada." }, { status: 409 });
  }
  if (current?.status === "processing" || current?.status === "pending_review") {
    return NextResponse.json({ error: "Ya tienes un pago en proceso para esta propuesta." }, { status: 409 });
  }
  if (await otherPaymentInFlight(admin, task.id, proposal.id)) {
    return NextResponse.json(
      { error: "Ya tienes un pago en proceso para otra propuesta de esta solicitud." },
      { status: 409 }
    );
  }

  const site = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");
  const isPublic = site.startsWith("https://");
  const back = `${site}/api/payments/mercadopago/return?task=${task.id}`;
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  try {
    const preference = await createPreference(
      {
        items: [
          {
            id: proposal.id,
            title: `ProTareas: ${task.subject}`.slice(0, 250),
            quantity: 1,
            unit_price: Number(proposal.price),
            currency_id: "MXN",
          },
        ],
        payer: user.email ? { email: user.email } : undefined,
        external_reference: proposal.id,
        back_urls: { success: back, pending: back, failure: back },
        // Mercado Pago solo acepta auto_return y avisos con URLs públicas (https).
        ...(isPublic ? { auto_return: "approved", notification_url: `${site}/api/payments/mercadopago/webhook` } : {}),
        statement_descriptor: "PROTAREAS",
        expires: true,
        expiration_date_to: expires,
      },
      `pref-${proposal.id}-${Math.floor(Date.now() / 60000)}`
    );
    return NextResponse.json({ url: preference.init_point });
  } catch (err) {
    console.error("[mercadopago] no se pudo crear la preferencia", err instanceof MercadoPagoError ? err.body : err);
    return NextResponse.json(
      { error: "No pudimos abrir Mercado Pago. Inténtalo de nuevo en unos minutos." },
      { status: 502 }
    );
  }
}
