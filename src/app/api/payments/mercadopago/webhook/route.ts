import { NextResponse } from "next/server";
import { verifyWebhookSignature, MercadoPagoError } from "@/lib/mercadopago";
import { syncMercadoPagoPayment } from "@/lib/payments";

// Avisos de Mercado Pago. Formatos aceptados:
//   Webhook: ?data.id=123&type=payment  + body { type: "payment", data: { id } }
//   IPN:     ?topic=payment&id=123
// El contenido del aviso no se cree: syncMercadoPagoPayment consulta el pago
// a la API con nuestro Access Token. La firma se valida además si hay secreto.
export async function POST(request: Request) {
  const url = new URL(request.url);
  const body = (await request.json().catch(() => ({}))) as {
    type?: string;
    topic?: string;
    data?: { id?: string | number };
  };

  const type = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? body?.type ?? body?.topic;
  const dataId = url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? body?.data?.id ?? null;

  if (type !== "payment" || !dataId) {
    return NextResponse.json({ received: true });
  }

  if (verifyWebhookSignature(request.headers, url.searchParams.get("data.id")) === false) {
    return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
  }

  try {
    const outcome = await syncMercadoPagoPayment(String(dataId));
    return NextResponse.json({ received: true, outcome: outcome.kind });
  } catch (err) {
    // 404 de Mercado Pago = el pago no es de nuestra cuenta: no reintentar.
    if (err instanceof MercadoPagoError && err.status === 404) {
      return NextResponse.json({ received: true, outcome: "ignored" });
    }
    console.error("[mercadopago] error procesando aviso", dataId, err);
    // 500 para que Mercado Pago reintente más tarde.
    return NextResponse.json({ error: "Error procesando el aviso" }, { status: 500 });
  }
}
