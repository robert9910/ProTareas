"use client";

import { useState } from "react";
import { SubmitButton } from "@/components/auth/FormParts";

// Botón del formulario GET a /auth/callback: muestra "cargando" y evita doble envío.
export function ConfirmButton({ label }: { label: string }) {
  const [loading, setLoading] = useState(false);
  return (
    <SubmitButton
      loading={loading}
      loadingLabel="Confirmando…"
      onClick={(e) => {
        if (loading) return e.preventDefault();
        // Deja que el formulario se envíe y luego bloquea el botón.
        setTimeout(() => setLoading(true), 0);
      }}
    >
      {label}
    </SubmitButton>
  );
}
