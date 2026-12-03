import crypto from "crypto";

// Cliente mínimo de la API REST de Mercado Pago (sin SDK: solo usamos
// 3 llamadas). Solo para código de servidor: usa el Access Token privado.
// Docs: https://www.mercadopago.com.mx/developers/es/reference

const API = "https://api.mercadopago.com";

export function mercadoPagoEnabled() {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN);
}

export class MercadoPagoError extends Error {
  constructor(
    message: string,
    public status: number,
    public body: unknown
  ) {
    super(message);
  }
}

async function mp<T>(path: string, init: RequestInit & { idempotencyKey?: string } = {}): Promise<T> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token) throw new MercadoPagoError("MERCADOPAGO_ACCESS_TOKEN no está configurado", 500, null);

  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (body as { message?: string } | null)?.message ?? res.statusText;
    throw new MercadoPagoError(`Mercado Pago ${res.status}: ${msg}`, res.status, body);
  }
  return body as T;
}

export type MpPreference = { id: string; init_point: string };

export type MpPayment = {
  id: number;
  status: string; // approved | pending | in_process | authorized | rejected | cancelled | refunded | charged_back
  status_detail: string | null;
  transaction_amount: number;
  currency_id: string;
  external_reference: string | null;
  date_approved: string | null;
};

export function createPreference(body: Record<string, unknown>, idempotencyKey: string) {
  return mp<MpPreference>("/checkout/preferences", { method: "POST", body: JSON.stringify(body), idempotencyKey });
}

export function getPayment(id: string) {
  return mp<MpPayment>(`/v1/payments/${encodeURIComponent(id)}`);
}

/** Reembolso total. La llave de idempotencia evita devolver dos veces. */
export function refundPayment(id: string) {
  return mp<unknown>(`/v1/payments/${encodeURIComponent(id)}/refunds`, {
    method: "POST",
    body: "{}",
    idempotencyKey: `refund-${id}`,
  });
}

/**
 * Valida la cabecera x-signature de los webhooks.
 * Plantilla oficial: "id:[data.id];request-id:[x-request-id];ts:[ts];"
 * (se omiten las partes que no vengan). Devuelve null si no hay secreto
 * configurado o el aviso no trae firma (formato IPN antiguo).
 */
export function verifyWebhookSignature(
  headers: Headers,
  dataId: string | null
): boolean | null {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  const header = headers.get("x-signature");
  if (!secret || !header) return null;

  const parts = Object.fromEntries(
    header.split(",").map((pair) => {
      const [k, ...v] = pair.split("=");
      return [k?.trim(), v.join("=").trim()];
    })
  );
  const { ts, v1 } = parts as { ts?: string; v1?: string };
  if (!ts || !v1) return false;

  const requestId = headers.get("x-request-id");
  let manifest = "";
  if (dataId) manifest += `id:${/^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId};`;
  if (requestId) manifest += `request-id:${requestId};`;
  manifest += `ts:${ts};`;

  const expected = crypto.createHmac("sha256", secret).update(manifest).digest();
  const received = Buffer.from(v1, "hex");
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}
