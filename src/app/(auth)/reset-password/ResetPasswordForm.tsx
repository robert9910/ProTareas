"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage, passwordScore } from "@/lib/auth-errors";
import { Field } from "@/components/auth/Field";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import {
  AuthHeading,
  FormNotice,
  Item,
  Stagger,
  SubmitButton,
  SuccessState,
} from "@/components/auth/FormParts";

const MIN_PASSWORD = 8;

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState({ password: false, confirm: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const inFlight = useRef(false);

  const passwordError =
    password.length < MIN_PASSWORD ? `Usa al menos ${MIN_PASSWORD} caracteres.` : null;
  const confirmError = !confirm
    ? "Confirma tu contraseña."
    : confirm !== password
      ? "Las contraseñas no coinciden."
      : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    setTouched({ password: true, confirm: true });
    if (passwordError || confirmError) return;

    inFlight.current = true;
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setError(authErrorMessage(updateError, "reset"));
      setLoading(false);
      inFlight.current = false;
      return;
    }

    setDone(true);
    setTimeout(() => {
      router.push("/dashboard");
      router.refresh();
    }, 1600);
  }

  if (done) {
    return (
      <SuccessState title="Contraseña actualizada.">
        Listo. Te estamos llevando a tu panel…
      </SuccessState>
    );
  }

  return (
    <Stagger className="flex flex-col gap-9">
      <Item>
        <AuthHeading
          eyebrow="Nueva contraseña"
          title={
            <>
              Elige una contraseña <em className="italic text-brand-dark">nueva.</em>
            </>
          }
          text="Úsala la próxima vez que inicies sesión en ProTareas."
        />
      </Item>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <Item>
          <FormNotice tone="error">{error}</FormNotice>
        </Item>
        <Item>
          <Field
            label="Nueva contraseña"
            name="new-password"
            autoComplete="new-password"
            required
            revealable
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            error={touched.password ? passwordError : null}
            hint={
              <PasswordStrength
                score={passwordScore(password)}
                hasValue={password.length > 0}
                min={MIN_PASSWORD}
              />
            }
          />
        </Item>
        <Item>
          <Field
            label="Confirmar contraseña"
            name="confirm-password"
            autoComplete="new-password"
            required
            revealable
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
            error={touched.confirm || (confirm.length > 0 && confirm.length >= password.length) ? confirmError : null}
            valid={confirm.length > 0 && !confirmError && !passwordError}
          />
        </Item>
        <Item className="pt-1">
          <SubmitButton loading={loading} loadingLabel="Guardando…">
            Guardar contraseña
          </SubmitButton>
        </Item>
      </form>
    </Stagger>
  );
}
