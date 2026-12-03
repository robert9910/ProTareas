import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthHeading } from "@/components/auth/FormParts";
import { ConfirmButton } from "./ConfirmButton";

export const metadata: Metadata = { title: "Confirmar", robots: { index: false } };

// Página intermedia de los enlaces de correo. El enlace del correo trae
// token_hash, pero NO lo canjea al abrirse: muchos correos (Outlook,
// antivirus, vistas previas) abren los enlaces solos y "gastarían" el
// token de un solo uso antes que la persona. El canje ocurre en
// /auth/callback cuando la persona da clic en el botón.
const COPY = {
  email: {
    eyebrow: "Confirma tu correo",
    title: "Activa tu cuenta.",
    text: "Un clic más y tu cuenta de ProTareas queda lista.",
    button: "Confirmar mi cuenta",
    next: "/dashboard",
  },
  signup: {
    eyebrow: "Confirma tu correo",
    title: "Activa tu cuenta.",
    text: "Un clic más y tu cuenta de ProTareas queda lista.",
    button: "Confirmar mi cuenta",
    next: "/dashboard",
  },
  recovery: {
    eyebrow: "Recuperar contraseña",
    title: "Crea una nueva contraseña.",
    text: "Confirma que fuiste tú quien la pidió y elige una contraseña nueva.",
    button: "Continuar",
    next: "/reset-password",
  },
  email_change: {
    eyebrow: "Cambio de correo",
    title: "Confirma tu nuevo correo.",
    text: "Al confirmar, usarás este correo para iniciar sesión en ProTareas.",
    button: "Confirmar nuevo correo",
    next: "/settings",
  },
} as const;

type ConfirmType = keyof typeof COPY;

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string }>;
}) {
  const { token_hash: tokenHash, type } = await searchParams;
  const copy = type && type in COPY ? COPY[type as ConfirmType] : null;

  return (
    <AuthShell>
      {tokenHash && copy ? (
        <form action="/auth/callback" method="get" className="flex flex-col gap-8">
          <AuthHeading eyebrow={copy.eyebrow} title={copy.title} text={copy.text} />
          <input type="hidden" name="token_hash" value={tokenHash} />
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="next" value={copy.next} />
          <ConfirmButton label={copy.button} />
        </form>
      ) : (
        <div className="flex flex-col gap-8">
          <AuthHeading
            eyebrow="Enlace no válido"
            title="Este enlace está incompleto."
            text="Abre de nuevo el botón del correo o pide un enlace nuevo."
          />
          <Link href="/login" className="self-start font-semibold text-night underline decoration-brand decoration-2 underline-offset-4">
            Ir a iniciar sesión
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
