"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { editProposal, withdrawProposal } from "@/app/(app)/tasks/[id]/actions";
import { advisorNet, COMMISSION_LABEL } from "@/lib/fees";
import { formatMoney } from "@/lib/dashboard/format";
import { btnDanger, btnPrimary, btnSecondary, inputClass } from "@/lib/ui";

// Acciones del asesor sobre su propuesta pendiente: editar precio/mensaje
// o retirarla. El servidor y la RLS (0012) vuelven a validar todo.
export function MyProposalActions({
  proposalId,
  price,
  message,
  locked,
}: {
  proposalId: string;
  price: number;
  message: string | null;
  locked: string | null; // motivo por el que no se puede cambiar
}) {
  const router = useRouter();
  const busy = useRef(false);
  const [mode, setMode] = useState<"idle" | "edit" | "withdraw">("idle");
  const [newPrice, setNewPrice] = useState(String(price));
  const [newMessage, setNewMessage] = useState(message ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    const res = await fn();
    busy.current = false;
    setLoading(false);
    if (!res.ok) return setError(res.error ?? "Algo salió mal.");
    setMode("idle");
    router.refresh();
  }

  if (locked) return <p className="text-[12.5px] text-night/50">{locked}</p>;

  return (
    <div className="flex w-full flex-col gap-3">
      {mode === "idle" && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setMode("edit")} className={btnSecondary}>
            <Pencil className="size-4" />
            Editar
          </button>
          <button type="button" onClick={() => setMode("withdraw")} className={btnDanger}>
            <Trash2 className="size-4" />
            Retirar
          </button>
        </div>
      )}

      {mode === "edit" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(() => editProposal(proposalId, Number(newPrice), newMessage));
          }}
          className="flex flex-col gap-3"
        >
          <label className="flex flex-col gap-1 text-sm font-semibold text-night">
            Precio (MXN)
            <input
              type="number"
              min="1"
              step="0.01"
              required
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              className={inputClass}
            />
            {Number(newPrice) > 0 && (
              <span className="text-[12.5px] font-normal text-night/55">
                Recibirías {formatMoney(advisorNet(Number(newPrice)))} (comisión del {COMMISSION_LABEL}).
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold text-night">
            Mensaje
            <textarea rows={3} maxLength={2000} value={newMessage} onChange={(e) => setNewMessage(e.target.value)} className={inputClass} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={loading} className={btnPrimary}>
              {loading ? "Guardando…" : "Guardar cambios"}
            </button>
            <button type="button" onClick={() => setMode("idle")} disabled={loading} className={btnSecondary}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {mode === "withdraw" && (
        <div className="flex flex-col gap-2 text-[13.5px] text-night">
          <p>El estudiante dejará de ver tu propuesta. Podrás enviar otra mientras la solicitud siga abierta.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => run(() => withdrawProposal(proposalId))} disabled={loading} className={btnDanger}>
              {loading ? "Retirando…" : "Sí, retirar"}
            </button>
            <button type="button" onClick={() => setMode("idle")} disabled={loading} className={btnSecondary}>
              Volver
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-[13px] font-medium text-[#b91c1c]">
          {error}
        </p>
      )}
    </div>
  );
}
