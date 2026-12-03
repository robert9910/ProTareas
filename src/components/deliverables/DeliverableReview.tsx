"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, MessageSquareWarning } from "lucide-react";
import { reviewDeliverable } from "@/app/(app)/tasks/[id]/deliverables";
import { btnPrimary, btnSecondary, inputClass } from "@/lib/ui";

// Revisión del estudiante sobre la última entrega: aprobar (cierra el
// proyecto) o pedir cambios con un comentario obligatorio.
export function DeliverableReview({ deliverableId, version }: { deliverableId: string; version: number }) {
  const router = useRouter();
  const busy = useRef(false);
  const [mode, setMode] = useState<"idle" | "confirm" | "changes">("idle");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(decision: "approve" | "changes") {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    const res = await reviewDeliverable(deliverableId, decision, feedback);
    busy.current = false;
    setLoading(false);
    if (!res.ok) return setError(res.error);
    setMode("idle");
    setFeedback("");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border border-status-pending/40 bg-status-pending/[0.06] p-4">
      <p className="text-[14px] text-night">
        <strong>Revisa la versión {version}.</strong> Si está todo bien, apruébala para cerrar el proyecto. Si falta algo, pide cambios.
      </p>

      {mode === "idle" && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setMode("confirm")} className={btnPrimary}>
            <Check className="size-4" />
            Aprobar entrega
          </button>
          <button type="button" onClick={() => setMode("changes")} className={btnSecondary}>
            <MessageSquareWarning className="size-4" />
            Pedir cambios
          </button>
        </div>
      )}

      {mode === "confirm" && (
        <div className="flex flex-col gap-2">
          <p className="text-[13.5px] text-night/70">
            Al aprobar, el proyecto queda cerrado y ya no se podrán pedir más cambios. ¿Confirmas?
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => send("approve")} disabled={loading} className={btnPrimary}>
              {loading ? "Aprobando…" : "Sí, aprobar y cerrar"}
            </button>
            <button type="button" onClick={() => setMode("idle")} disabled={loading} className={btnSecondary}>
              Volver
            </button>
          </div>
        </div>
      )}

      {mode === "changes" && (
        <div className="flex flex-col gap-2">
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            maxLength={2000}
            rows={4}
            autoFocus
            placeholder="¿Qué necesitas que cambie? Sé lo más específico posible."
            aria-label="Cambios que necesitas"
            className={inputClass}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => send("changes")}
              disabled={loading || feedback.trim().length < 5}
              className={btnPrimary}
            >
              {loading ? "Enviando…" : "Enviar cambios al asesor"}
            </button>
            <button type="button" onClick={() => setMode("idle")} disabled={loading} className={btnSecondary}>
              Volver
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-[13.5px] font-medium text-[#b91c1c]">
          {error}
        </p>
      )}
    </div>
  );
}
