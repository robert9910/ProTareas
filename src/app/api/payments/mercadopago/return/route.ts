import { NextResponse } from "next/server";
import { syncMercadoPagoPayment } from "@/lib/payments";

// Página de regreso desde el checkout. Sincroniza el pago al instante
// (sin esperar el webhook, que puede tardar o no estar configurado) y
// regresa al estudiante a su solicitud con el resultado.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const task = url.searchParams.get("task") ?? "";
  const paymentId = url.searchParams.get("payment_id") ?? url.searchParams.get("collection_id");
  const safeTask = /^[0-9a-f-]{36}$/i.test(task) ? task : null;
  const dest = (result: string) =>
    NextResponse.redirect(new URL(safeTask ? `/tasks/${safeTask}?pago=${result}#propuestas` : `/dashboard?pago=${result}`, request.url));

  // Sin pago: el estudiante cerró o canceló el checkout.
  if (!paymentId || paymentId === "null") return dest("cancelado");

  try {
    const outcome = await syncMercadoPagoPayment(paymentId);
    switch (outcome.kind) {
      case "approved":
        return dest("aprobado");
      case "processing":
        return dest("pendiente");
      case "rejected":
        return dest("rechazado");
      case "refunded":
        return dest("devuelto");
      default:
        return dest("verificando");
    }
  } catch (err) {
    console.error("[mercadopago] error sincronizando retorno", paymentId, err);
    // El webhook lo terminará de confirmar.
    return dest("verificando");
  }
}
