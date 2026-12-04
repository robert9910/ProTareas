"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { submitProposal } from "@/app/(app)/tasks/[id]/actions";
import { inputClass, card } from "@/lib/ui";
import { advisorNet, commissionOf, COMMISSION_LABEL } from "@/lib/fees";
import { formatMoney } from "@/lib/dashboard/format";

export function ProposalForm({ taskId, budgetLabel }: { taskId: string; budgetLabel?: string | null }) {
  const router = useRouter();
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return; // evita envíos duplicados
    setError(null);
    busy.current = true;
    setLoading(true);

    const result = await submitProposal(taskId, Number(price), message);

    if (!result.ok) {
      setError(result.error);
      setLoading(false);
      busy.current = false;
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className={`flex flex-col gap-4 ${card}`}>
      <div>
        <h2 className="font-display text-[1.7rem] leading-none text-night">Enviar propuesta</h2>
        <p className="mt-1.5 text-[13.5px] text-night/55">
          {budgetLabel ? `El estudiante indicó un presupuesto de ${budgetLabel}. ` : ""}Tu precio y tu mensaje los verá solo el estudiante.
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="price" className="text-sm font-semibold text-night">
          Precio (MXN)
        </label>
        <input
          id="price"
          type="number"
          min="1"
          step="0.01"
          required
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className={inputClass}
          aria-describedby="price-net"
        />
        <p id="price-net" className="text-[12.5px] text-night/55" aria-live="polite">
          {Number(price) > 0
            ? `El estudiante paga ${formatMoney(Number(price))}. Tú recibes ${formatMoney(advisorNet(Number(price)))} (comisión de ProTareas del ${COMMISSION_LABEL}: ${formatMoney(commissionOf(Number(price)))}).`
            : `ProTareas cobra ${COMMISSION_LABEL} de comisión sobre el precio de tu propuesta.`}
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="message" className="text-sm font-semibold text-night">
          Mensaje para el estudiante
        </label>
        <textarea
          id="message"
          rows={4}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Cómo lo resolverías, en cuánto tiempo y tu experiencia en el tema."
          className={inputClass}
        />
      </div>

      {error && (
        <p role="alert" className="border-l-2 border-status-rejected bg-status-rejected/[0.06] px-3 py-2 text-sm text-night">
          {error}
        </p>
      )}

      <button type="submit" disabled={loading} className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-night px-5 text-[14px] font-semibold text-paper transition hover:bg-night-soft disabled:opacity-50">
        {loading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        {loading ? "Enviando…" : "Enviar propuesta"}
      </button>
    </form>
  );
}
