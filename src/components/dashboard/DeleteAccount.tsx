"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteAccount } from "@/app/(app)/settings/actions";
import { btnDanger, btnSecondary, inputClass } from "@/lib/ui";

export function DeleteAccount() {
  const router = useRouter();
  const busy = useRef(false);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    const res = await deleteAccount(text);
    busy.current = false;
    setLoading(false);
    if (!res.ok) return setError(res.error);
    router.replace("/");
    router.refresh();
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={btnDanger}>
        <Trash2 className="size-4" />
        Eliminar mi cuenta
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="flex max-w-md flex-col gap-2 text-[13.5px] text-night">
      <p>
        Se borrarán tu cuenta, tus solicitudes, propuestas, mensajes y archivos. No se puede deshacer. Escribe{" "}
        <strong>ELIMINAR</strong> para confirmar.
      </p>
      <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Escribe ELIMINAR para confirmar" className={inputClass} autoComplete="off" />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={loading || text.trim().toUpperCase() !== "ELIMINAR"} className={btnDanger}>
          {loading ? "Eliminando…" : "Eliminar definitivamente"}
        </button>
        <button type="button" onClick={() => setOpen(false)} disabled={loading} className={btnSecondary}>
          Cancelar
        </button>
      </div>
      {error && (
        <p role="alert" className="font-medium text-[#b91c1c]">
          {error}
        </p>
      )}
    </form>
  );
}
