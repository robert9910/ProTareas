"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { XCircle } from "lucide-react";
import { cancelTask } from "@/app/(app)/tasks/[id]/actions";
import { btnDanger, btnSecondary } from "@/lib/ui";

export function CancelTaskButton({ taskId }: { taskId: string }) {
  const router = useRouter();
  const busy = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    const res = await cancelTask(taskId);
    busy.current = false;
    setLoading(false);
    if (!res.ok) return setError(res.error);
    setConfirming(false);
    router.refresh();
  }

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={btnSecondary}>
        <XCircle className="size-4" />
        Cancelar solicitud
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-2 text-[13.5px] text-night">
      <p>La solicitud dejará de recibir propuestas y las pendientes ya no se podrán aceptar. ¿Confirmas?</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={confirm} disabled={loading} className={btnDanger}>
          {loading ? "Cancelando…" : "Sí, cancelar"}
        </button>
        <button type="button" onClick={() => setConfirming(false)} disabled={loading} className={btnSecondary}>
          Volver
        </button>
      </div>
      {error && <p role="alert" className="font-medium text-[#b91c1c]">{error}</p>}
    </div>
  );
}
