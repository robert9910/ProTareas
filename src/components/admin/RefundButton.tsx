"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Undo2 } from "lucide-react";
import { btnDanger, btnSecondary } from "@/lib/ui";

export function RefundButton({
  paymentId,
  provider,
  paidOut,
  taskStatus,
}: {
  paymentId: string;
  provider: string;
  paidOut: boolean;
  taskStatus: string;
}) {
  const router = useRouter();
  const busy = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refund() {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/payments/${paymentId}/refund`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    busy.current = false;
    setLoading(false);
    if (!res.ok) return setError(data.error ?? "No se pudo hacer la devolución.");
    setConfirming(false);
    router.refresh();
  }

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={btnDanger}>
        <Undo2 className="size-4" />
        Devolver
      </button>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2 rounded-md border border-status-rejected/30 bg-status-rejected/[0.05] p-3 text-[13px] text-night sm:max-w-sm">
      <p>
        {provider === "mercadopago"
          ? "Se devolverá el monto completo a la tarjeta o cuenta del estudiante por Mercado Pago."
          : "Este pago fue por transferencia: haz tú la devolución al estudiante y aquí solo quedará registrada."}
        {taskStatus === "assigned" && " El proyecto se cancelará."}
      </p>
      {paidOut && (
        <p className="font-semibold text-[#b91c1c]">Ojo: ya registraste un pago al asesor por este proyecto.</p>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={refund} disabled={loading} className={btnDanger}>
          {loading ? "Devolviendo…" : "Sí, devolver"}
        </button>
        <button type="button" onClick={() => setConfirming(false)} disabled={loading} className={btnSecondary}>
          Cancelar
        </button>
      </div>
      {error && <p role="alert" className="font-medium text-[#b91c1c]">{error}</p>}
    </div>
  );
}
