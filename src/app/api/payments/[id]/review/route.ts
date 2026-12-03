import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";
import { acceptPaidProposal } from "@/lib/payments";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { decision } = await request.json();

  if (decision !== "approve" && decision !== "reject") {
    return NextResponse.json({ error: "Decision invalida" }, { status: 400 });
  }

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
    .select("id, task_id, proposal_id, status")
    .eq("id", id)
    .single();

  if (!payment || payment.status !== "pending_review") {
    return NextResponse.json({ error: "Pago no valido" }, { status: 404 });
  }

  if (decision === "reject") {
    await admin.from("payments").update({ status: "rejected" }).eq("id", payment.id);
    return NextResponse.json({ ok: true });
  }

  // Aceptar + asignar + rechazar las demás en una sola transacción.
  const result = await acceptPaidProposal(admin, payment.proposal_id);
  if (result === "conflict") {
    return NextResponse.json(
      { error: "La solicitud ya fue asignada o la propuesta ya no está disponible. Rechaza este comprobante y devuelve el depósito." },
      { status: 409 }
    );
  }

  await admin.from("payments").update({ status: "approved", paid_at: new Date().toISOString() }).eq("id", payment.id);

  return NextResponse.json({ ok: true });
}
