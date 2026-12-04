"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { btnPrimary, btnSecondary, inputClass } from "@/lib/ui";

export function PayoutForm({ paymentId, suggested, max }: { paymentId: string; suggested: number; max: number }) {
  const router = useRouter();
  const busy = useRef(false);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(suggested));
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    const res = await fetch("/api/admin/payouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId, amount: Number(amount), note }),
    });
    const data = await res.json().catch(() => ({}));
    busy.current = false;
    setLoading(false);
    if (!res.ok) return setError(data.error ?? "No se pudo registrar el pago.");
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={btnSecondary}>
        <Check className="size-4" />
        Marcar como pagado
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-2 sm:max-w-sm">
      <label className="flex flex-col gap-1 text-[13px] font-semibold text-night">
        Monto que le pagaste (MXN)
        <input
          type="number"
          min="0.01"
          step="0.01"
          max={max}
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-1 text-[13px] font-semibold text-night">
        Nota (opcional)
        <input
          type="text"
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ej. SPEI folio 12345"
          className={inputClass}
        />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className={btnPrimary}>
          {loading ? "Guardando…" : "Confirmar pago"}
        </button>
        <button type="button" onClick={() => setOpen(false)} disabled={loading} className={btnSecondary}>
          Cancelar
        </button>
      </div>
      {error && <p role="alert" className="text-[13px] font-medium text-[#b91c1c]">{error}</p>}
    </form>
  );
}
