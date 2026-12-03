"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, CreditCard, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { btnPrimary, btnSecondary, btnDanger, inputClass } from "@/lib/ui";

const BANK_ACCOUNT = "4152 3146 2608 0215";
const BANK_HOLDER = "Roberto Aguilar";

type Payment = { id: string; status: string; provider?: string | null } | null;

export function ProposalActions({
  proposalId,
  studentId,
  payment,
  mercadoPago,
}: {
  proposalId: string;
  studentId: string;
  payment: Payment;
  /** El servidor tiene configurado Mercado Pago. */
  mercadoPago: boolean;
}) {
  const router = useRouter();
  const busy = useRef(false);
  const manualRejected = payment?.status === "rejected" && payment.provider !== "mercadopago";
  const [showUpload, setShowUpload] = useState(manualRejected && !mercadoPago);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<"upload" | "reject" | "mp" | null>(null);
  const [error, setError] = useState<string | null>(null);

  function start(kind: "upload" | "reject" | "mp") {
    if (busy.current) return false;
    busy.current = true;
    setError(null);
    setLoading(kind);
    return true;
  }
  function stop(message?: string) {
    busy.current = false;
    setLoading(null);
    if (message) setError(message);
  }

  async function handleMercadoPago() {
    if (!start("mp")) return;
    try {
      const res = await fetch("/api/payments/mercadopago/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) return stop(data.error ?? "No pudimos abrir Mercado Pago. Inténtalo de nuevo.");
      // Se queda "cargando" mientras el navegador sale hacia Mercado Pago.
      window.location.assign(data.url);
    } catch {
      stop("No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.");
    }
  }

  async function handleReject() {
    if (!start("reject")) return;
    const supabase = createClient();
    const { error: rejectError } = await supabase.from("proposals").update({ status: "rejected" }).eq("id", proposalId);
    stop(rejectError ? "No se pudo rechazar la propuesta." : undefined);
    if (!rejectError) router.refresh();
  }

  async function handleUpload() {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError("La imagen no puede pesar más de 10 MB.");
      return;
    }
    if (!start("upload")) return;

    const supabase = createClient();
    const path = `${studentId}/${proposalId}/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage.from("payment-proofs").upload(path, file);
    if (uploadError) return stop("No se pudo subir el comprobante. Intenta de nuevo.");

    const res = await fetch("/api/payments/submit-proof", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proposalId, proofPath: path }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return stop(data.error ?? "No se pudo enviar el comprobante.");

    stop();
    router.refresh();
  }

  if (payment?.status === "pending_review") {
    return (
      <p className="rounded-md bg-status-pending/10 px-3 py-2 text-sm font-medium text-[#9a6206]">
        Comprobante enviado. Lo estamos revisando y te avisaremos cuando se confirme.
      </p>
    );
  }

  if (payment?.status === "processing") {
    return (
      <p className="rounded-md bg-status-pending/10 px-3 py-2 text-sm font-medium text-[#9a6206]">
        Tu pago con Mercado Pago está en proceso (por ejemplo, pago en OXXO o transferencia). En cuanto se
        acredite, la propuesta se acepta sola.
      </p>
    );
  }

  const notice =
    payment?.status === "refunded"
      ? "Te devolvimos un pago anterior de esta propuesta. Puedes intentarlo de nuevo."
      : payment?.status === "rejected"
        ? payment.provider === "mercadopago"
          ? "Tu pago anterior no se completó. Intenta de nuevo o usa otro método."
          : "Tu comprobante anterior fue rechazado. Puedes pagar de nuevo."
        : null;

  return (
    <div className="flex flex-col gap-3 border-t border-night/10 pt-3">
      {notice && <p className="text-sm font-medium text-[#b91c1c]">{notice}</p>}

      {!showUpload ? (
        <div className="flex flex-wrap gap-2">
          {mercadoPago && (
            <button onClick={handleMercadoPago} disabled={loading !== null} className={btnPrimary}>
              <CreditCard className="size-4" />
              {loading === "mp" ? "Abriendo Mercado Pago…" : "Aceptar y pagar con Mercado Pago"}
            </button>
          )}
          <button
            onClick={() => setShowUpload(true)}
            disabled={loading !== null}
            className={mercadoPago ? btnSecondary : btnPrimary}
          >
            <Banknote className="size-4" />
            {mercadoPago ? "Pagar por transferencia" : "Aceptar y pagar por transferencia"}
          </button>
          <button onClick={handleReject} disabled={loading !== null} className={btnDanger}>
            <X className="size-4" />
            {loading === "reject" ? "Rechazando…" : "Rechazar"}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-md bg-stone-soft/50 p-3">
          <p className="text-sm text-night/70">
            Realiza tu depósito o transferencia a nombre de <strong className="text-night">{BANK_HOLDER}</strong>,
            cuenta <strong className="text-night">{BANK_ACCOUNT}</strong>, y sube la foto de tu comprobante. Lo
            revisamos a mano, así que puede tardar un poco más que Mercado Pago.
          </p>
          <input
            type="file"
            accept="image/*"
            aria-label="Foto del comprobante"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className={inputClass}
          />
          <div className="flex flex-wrap gap-2">
            <button onClick={handleUpload} disabled={!file || loading !== null} className={btnPrimary}>
              <Upload className="size-4" />
              {loading === "upload" ? "Enviando…" : "Enviar comprobante"}
            </button>
            <button onClick={() => setShowUpload(false)} disabled={loading !== null} className={btnSecondary}>
              Volver
            </button>
          </div>
        </div>
      )}

      {mercadoPago && !showUpload && (
        <p className="text-[12.5px] text-night/50">
          Con Mercado Pago pagas con tarjeta, saldo o los medios que tenga disponibles (como efectivo en tiendas). La propuesta se acepta en cuanto se
          acredita el pago.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-[#b91c1c]">
          {error}
        </p>
      )}
    </div>
  );
}
