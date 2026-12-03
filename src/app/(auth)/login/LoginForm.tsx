"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage, EMAIL_PATTERN } from "@/lib/auth-errors";
import { Field } from "@/components/auth/Field";
import { AuthHeading, FormNotice, Item, Stagger, SubmitButton } from "@/components/auth/FormParts";
import { ResendConfirmation } from "@/components/auth/ResendConfirmation";

// Mensajes que llegan por query desde /auth/callback.
const NOTICES: Record<string, string> = {
  enlace: "Ese enlace ya no es válido o expiró. Solicita uno nuevo e inténtalo otra vez.",
  confirmado: "Tu correo quedó confirmado. Ya puedes iniciar sesión.",
};

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Correo sin confirmar: se ofrece reenviar el enlace a ese correo.
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const inFlight = useRef(false);

  const notice = params.get("aviso");
  const linkError = notice === "enlace" ? NOTICES.enlace : null;
  const success = notice === "confirmado" ? NOTICES.confirmado : null;

  const emailError =
    touched.email && !email.trim()
      ? "Escribe tu correo electrónico."
      : touched.email && !EMAIL_PATTERN.test(email.trim())
        ? "Ese correo no parece válido."
        : null;
  const passwordError = touched.password && !password ? "Escribe tu contraseña." : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return; // evita envíos duplicados
    setTouched({ email: true, password: true });
    if (!EMAIL_PATTERN.test(email.trim()) || !password) return;

    inFlight.current = true;
    setError(null);
    setUnconfirmed(null);
    setLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(authErrorMessage(signInError, "login"));
      if (signInError.code === "email_not_confirmed") setUnconfirmed(email.trim());
      setLoading(false);
      inFlight.current = false;
      return;
    }

    // Mismo destino que antes del rediseño; el proxy reenvía a la
    // cuenta admin a /admin/payments.
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <Stagger className="flex flex-col gap-9">
      <Item>
        <AuthHeading
          eyebrow="Iniciar sesión"
          title={
            <>
              Qué bueno tenerte <em className="italic text-brand-dark">de vuelta</em>
            </>
          }
          text="Inicia sesión para continuar con tus proyectos."
        />
      </Item>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <Item>
          <FormNotice tone="success">{!error && success}</FormNotice>
          <FormNotice tone="error">{error ?? linkError}</FormNotice>
          {unconfirmed && <ResendConfirmation email={unconfirmed} className="mt-3" />}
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
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            error={emailError}
          />
        </Item>

        <Item className="flex flex-col gap-2">
          <Field
            label="Contraseña"
            name="password"
            autoComplete="current-password"
            required
            revealable
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            error={passwordError}
          />
          <Link
            href="/forgot-password"
            className="self-end rounded text-[13px] font-semibold text-brand-dark underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </Item>

        <Item className="pt-1">
          <SubmitButton loading={loading} loadingLabel="Entrando…">
            Iniciar sesión
          </SubmitButton>
        </Item>
      </form>

      <Item>
        <p className="border-t border-night/10 pt-6 text-[15px] text-night/60">
          ¿Aún no tienes cuenta?{" "}
          <Link
            href="/register"
            className="rounded font-semibold text-night underline decoration-brand decoration-2 underline-offset-4 transition hover:decoration-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
          >
            Crear una cuenta
          </Link>
        </p>
      </Item>
    </Stagger>
  );
}
