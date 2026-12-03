"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PackageCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { btnSecondary, btnSuccess } from "@/lib/ui";

// Marcar como entregada no se puede deshacer (la RLS solo permite
// assigned → completed), así que se pide una confirmación en línea.
export function TaskCompleteButton({ taskId }: { taskId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  async function handleComplete() {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    const { error: updateError } = await createClient().from("tasks").update({ status: "completed" }).eq("id", taskId);
    if (updateError) {
      setError("No pudimos marcar la entrega. Inténtalo de nuevo.");
      setLoading(false);
      busy.current = false;
      return;
    }
    router.refresh();
  }

  if (!confirming) {
    return (
      <button onClick={() => setConfirming(true)} className={btnSuccess}>
        <PackageCheck className="size-4" />
        Marcar como entregada
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-night/70">¿Ya entregaste el trabajo al estudiante?</span>
        <button onClick={handleComplete} disabled={loading} className={btnSuccess}>
          {loading ? <Loader2 className="size-4 animate-spin" /> : <PackageCheck className="size-4" />}
          {loading ? "Marcando…" : "Sí, entregado"}
        </button>
        <button onClick={() => setConfirming(false)} disabled={loading} className={btnSecondary}>
          Cancelar
        </button>
      </div>
      {error && (
        <p role="alert" className="text-[13px] text-status-rejected">
          {error}
        </p>
      )}
    </div>
  );
}
