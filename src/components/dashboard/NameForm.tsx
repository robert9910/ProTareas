"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

// Guarda el nombre en user_metadata.full_name de Supabase Auth (mismo
// lugar que el registro). No toca tablas de la base.
export function NameForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const busy = useRef(false);
  const trimmed = name.trim();
  const unchanged = trimmed === initialName.trim();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current || trimmed.length < 2 || unchanged) return;
    busy.current = true;
    setState("saving");
    const { error } = await createClient().auth.updateUser({ data: { full_name: trimmed } });
    busy.current = false;
    if (error) {
      setState("error");
      return;
    }
    setState("saved");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="flex-1">
        <label htmlFor="full-name" className="sr-only">
          Nombre completo
        </label>
        <input
          id="full-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setState("idle");
          }}
          autoComplete="name"
          placeholder="Nombre completo"
          className="h-11 w-full rounded-md border border-night/15 bg-white/70 px-3 text-[15px] text-night outline-none focus:border-night/40 focus:bg-white"
        />
        {state === "error" && (
          <p role="alert" className="mt-1.5 text-[13px] text-status-rejected">
            No pudimos guardar tu nombre. Inténtalo de nuevo.
          </p>
        )}
        {trimmed.length > 0 && trimmed.length < 2 && <p className="mt-1.5 text-[13px] text-night/50">Escribe al menos 2 letras.</p>}
      </div>
      <button
        type="submit"
        disabled={state === "saving" || unchanged || trimmed.length < 2}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-night px-5 text-[14px] font-semibold text-paper transition hover:bg-night-soft disabled:opacity-40"
      >
        {state === "saving" ? <Loader2 className="size-4 animate-spin" /> : state === "saved" ? <Check className="size-4" /> : null}
        {state === "saving" ? "Guardando…" : state === "saved" ? "Guardado" : "Guardar"}
      </button>
    </form>
  );
}
