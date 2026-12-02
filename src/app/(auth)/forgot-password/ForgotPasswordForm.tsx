"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage, EMAIL_PATTERN } from "@/lib/auth-errors";
import { Field } from "@/components/auth/Field";
import {
  AuthHeading,
  FormNotice,
  Item,
  Stagger,
  SubmitButton,
  SuccessState,
} from "@/components/auth/FormParts";

const backLink =
  "inline-flex items-center gap-1.5 self-start rounded text-sm font-semibold text-night/60 transition hover:text-night focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const inFlight = useRef(false);

  const trimmed = email.trim();
  const emailError = !touched
    ? null
    : !trimmed
      ? "Escribe tu correo electrónico."
      : !EMAIL_PATTERN.test(trimmed)
        ? "Ese correo no parece válido."
        : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    setTouched(true);
    if (!EMAIL_PATTERN.test(trimmed)) return;

    inFlight.current = true;
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmed, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });

    setLoading(false);
    inFlight.current = false;

    if (resetError) {
      setError(authErrorMessage(resetError, "recover"));
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <SuccessState
        title="Revisa tu correo."
        action={
          <Link href="/login" className={backLink}>
            <ArrowLeft className="size-4" />
            Volver a iniciar sesión
          </Link>
        }
      >
        {/* Mismo mensaje exista o no la cuenta: no revela qué correos están registrados. */}
        Si <strong className="text-night">{trimmed}</strong> tiene una cuenta en ProTareas,
        recibirás un enlace para crear una nueva contraseña. El enlace caduca pronto, así que
        úsalo en cuanto llegue.
      </SuccessState>
    );
  }

  return (
    <Stagger className="flex flex-col gap-9">
      <Item>
        <Link href="/login" className={backLink}>
          <ArrowLeft className="size-4" />
          Volver
        </Link>
      </Item>
      <Item>
        <AuthHeading
          eyebrow="Recuperar acceso"
          title={
            <>
              Te ayudamos a <em className="italic text-brand-dark">volver.</em>
            </>
          }
          text="Escribe el correo con el que te registraste y te enviaremos un enlace para crear una nueva contraseña."
        />
      </Item>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <Item>
          <FormNotice tone="error">{error}</FormNotice>
        </Item>
        <Item>
          <Field
            label="Correo electrónico"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched(true)}
            error={emailError}
          />
        </Item>
        <Item className="pt-1">
          <SubmitButton loading={loading} loadingLabel="Enviando…">
            Enviar enlace
          </SubmitButton>
        </Item>
      </form>
    </Stagger>
  );
}
