// Envío de mensajes por la API oficial de WhatsApp Business (Cloud API
// de Meta). Solo se usa en código de servidor.
//
// WhatsApp no permite mandar texto libre a alguien que no te escribió
// en las últimas 24 h: los avisos tienen que ir con una plantilla
// aprobada por Meta. Ver README → "Notificaciones por WhatsApp".

import { normalizePhone } from "@/lib/phone";

export { normalizePhone };

const API_VERSION = process.env.WHATSAPP_API_VERSION || "v23.0";

export function isWhatsAppConfigured() {
  return Boolean(
    process.env.WHATSAPP_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID &&
      process.env.WHATSAPP_TEMPLATE_NAME
  );
}

// Los parámetros de plantilla no aceptan saltos de línea, tabs ni más
// de 4 espacios seguidos, y conviene mantenerlos cortos.
function cleanParam(text: string, max = 120) {
  const clean = text.replace(/[\n\r\t]+/g, " ").replace(/ {2,}/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean || "-";
}

/** Plantilla para avisar al estudiante de una propuesta nueva (opcional). */
export function isProposalNoticeConfigured() {
  return Boolean(
    process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_PROPOSAL_TEMPLATE_NAME
  );
}

export async function sendWhatsAppTemplate(to: string, params: string[], templateName = process.env.WHATSAPP_TEMPLATE_NAME) {
  const res = await fetch(
    `https://graph.facebook.com/${API_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: templateName,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "es_MX" },
          components: [
            {
              type: "body",
              parameters: params.map((p) => ({ type: "text", text: cleanParam(p) })),
            },
          ],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    }
  );

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`WhatsApp ${res.status}: ${body.slice(0, 300)}`);
  }
}
