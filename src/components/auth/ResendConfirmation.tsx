"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage } from "@/lib/auth-errors";

const COOLDOWN = 60;

// "¿No te llegó?": vuelve a enviar el correo de confirmación de registro.
// Espera de 60 s entre envíos (Supabase además limita por hora).
export function ResendConfirmation({ email, className = "" }: { email: string; className?: string }) {
  const [wait, setWait] = useState(0);
  const [state, setState] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function resend() {
    if (busy.current || wait) return;
    busy.current = true;
    setLoading(true);
    setState(null);
    const { error } = await createClient().auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
    });
    busy.current = false;
    setLoading(false);
    if (error) {
      setState({ tone: "error", text: authErrorMessage(error, "recover") });
      if (error.status === 429) setWait(COOLDOWN);
      return;
    }
    setState({ tone: "ok", text: `Listo, te enviamos otro correo a ${email}.` });
    setWait(COOLDOWN);
  }

  return (
    <div className={`flex flex-col gap-2 text-[14px] ${className}`}>
      <p className="text-night/60">
        ¿No te llegó?{" "}
        <button
          type="button"
          onClick={resend}
          disabled={loading || wait > 0}
          className="rounded font-semibold text-night underline decoration-brand decoration-2 underline-offset-4 hover:decoration-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
        >
          {loading ? "Enviando…" : wait ? `Reenviar en ${wait} s` : "Reenviar correo"}
        </button>
      </p>
      {state && (
        <p role={state.tone === "error" ? "alert" : "status"} className={state.tone === "error" ? "text-[#b91c1c]" : "text-[#15803d]"}>
          {state.text}
        </p>
      )}
    </div>
  );
}
