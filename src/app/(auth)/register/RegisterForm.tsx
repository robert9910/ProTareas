"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { BookOpen, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage, EMAIL_PATTERN, passwordScore } from "@/lib/auth-errors";
import { Field } from "@/components/auth/Field";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { useSetAuthAccent } from "@/components/auth/AuthShell";
import { ResendConfirmation } from "@/components/auth/ResendConfirmation";
import {
  AuthHeading,
  FormNotice,
  Item,
  Stagger,
  SubmitButton,
  SuccessState,
} from "@/components/auth/FormParts";

// Los dos únicos roles que admite public.users (check en 0001_init.sql).
type Role = "student" | "advisor";

const ROLES: { value: Role; title: string; text: string; icon: typeof BookOpen }[] = [
  {
    value: "student",
    title: "Estudiante",
    text: "Busco apoyo para mis tareas, investigaciones o proyectos.",
    icon: BookOpen,
  },
  {
    value: "advisor",
    title: "Asesor",
    text: "Quiero compartir mis conocimientos y ofrecer asesoría.",
    icon: GraduationCap,
  },
];

const MIN_PASSWORD = 8;

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const setAccent = useSetAuthAccent();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  // Se conserva ?rol=asesor para preseleccionar (lo usa la portada).
  const [role, setRole] = useState<Role>(params.get("rol") === "asesor" ? "advisor" : "student");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    setAccent(role);
    return () => setAccent(null);
  }, [role, setAccent]);

  const touch = (k: string) => setTouched((t) => ({ ...t, [k]: true }));
  const trimmedEmail = email.trim();

  const errors = {
    fullName: fullName.trim().length < 2 ? "Escribe tu nombre completo." : null,
    email: !trimmedEmail
      ? "Escribe tu correo electrónico."
      : !EMAIL_PATTERN.test(trimmedEmail)
        ? "Ese correo no parece válido."
        : null,
    password:
      password.length < MIN_PASSWORD ? `Usa al menos ${MIN_PASSWORD} caracteres.` : null,
    confirm: !confirm
      ? "Confirma tu contraseña."
      : confirm !== password
        ? "Las contraseñas no coinciden."
        : null,
    terms: !acceptedTerms
      ? "Necesitas aceptar los Términos y el Aviso de Privacidad para continuar."
      : null,
  };
  const show = (k: keyof typeof errors) => (touched[k] ? errors[k] : null);
  // La coincidencia se valida en tiempo real en cuanto hay algo escrito.
  const confirmError =
    touched.confirm || (confirm.length >= password.length && confirm.length > 0)
      ? errors.confirm
      : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    setTouched({ fullName: true, email: true, password: true, confirm: true, terms: true });
    if (Object.values(errors).some(Boolean)) return;

    inFlight.current = true;
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        // `role` lo lee el trigger handle_new_user (sin cambios).
        // `full_name` queda en user_metadata de Supabase Auth; no se
        // agregó columna nueva a public.users.
        data: { role, full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });

    if (signUpError) {
      setError(authErrorMessage(signUpError, "register"));
      setLoading(false);
      inFlight.current = false;
      return;
    }

    // Con confirmación de correo activa, Supabase no devuelve error si el
    // correo ya existe: devuelve un usuario sin identidades.
    if (data.user && data.user.identities?.length === 0) {
      setError("Este correo ya tiene una cuenta registrada.");
      setLoading(false);
      inFlight.current = false;
      return;
    }

    if (data.session) {
      router.push("/dashboard");
      router.refresh();
      return;
    }

    setLoading(false);
    setSentTo(trimmedEmail);
  }

  if (sentTo) {
    return (
      <SuccessState
        title="Tu cuenta se creó correctamente."
        action={
          <div className="flex flex-col gap-5">
            <ResendConfirmation email={sentTo} />
            <Link
              href="/login"
              className="self-start rounded font-semibold text-night underline decoration-brand decoration-2 underline-offset-4 hover:decoration-brand-dark"
            >
              Ir a iniciar sesión
            </Link>
          </div>
        }
      >
        Revisa tu correo para continuar. Enviamos un enlace de confirmación a{" "}
        <strong className="text-night">{sentTo}</strong>. Si no lo ves en unos minutos, busca en
        la carpeta de spam.
      </SuccessState>
    );
  }

  const score = passwordScore(password);

  return (
    <Stagger className="flex flex-col gap-8">
      <Item>
        <AuthHeading
          eyebrow="Crear cuenta"
          title={
            <>
              Comienza algo <em className="italic text-brand-dark">importante.</em>
            </>
          }
          text="Crea tu cuenta y encuentra el apoyo que necesitas para avanzar."
        />
      </Item>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <Item>
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-night/50">
              ¿Cómo usarás ProTareas?
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              {ROLES.map(({ value, title, text, icon: Icon }) => {
                const active = role === value;
                return (
                  <label
                    key={value}
                    className={`relative flex cursor-pointer flex-col gap-2 border p-3.5 transition-colors duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-dark sm:p-4 ${
                      active
                        ? "border-night bg-night text-paper"
                        : "border-night/15 bg-white/60 text-night hover:border-night/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={value}
                      checked={active}
                      onChange={() => setRole(value)}
                      aria-label={title}
                      className="sr-only"
                    />
                    <span className="flex items-center justify-between">
                      <Icon className={`size-5 ${active ? "text-brand" : "text-night/45"}`} aria-hidden="true" />
                      <span
                        className={`flex size-4 items-center justify-center rounded-full border ${
                          active ? "border-brand" : "border-night/25"
                        }`}
                        aria-hidden="true"
                      >
                        {active && (
                          <motion.span
                            layoutId={reduce ? undefined : "role-dot"}
                            className="size-2 rounded-full bg-brand"
                          />
                        )}
                      </span>
                    </span>
                    <span className="font-display text-xl leading-none">{title}</span>
                    <span className={`text-[12.5px] leading-snug ${active ? "text-paper/65" : "text-night/55"}`}>
                      {text}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Item>

        <Item>
          <Field
            label="Nombre completo"
            name="name"
            autoComplete="name"
            autoCapitalize="words"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            onBlur={() => touch("fullName")}
            error={show("fullName")}
            valid={touched.fullName && !errors.fullName}
          />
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
            onBlur={() => touch("email")}
            error={show("email")}
            valid={touched.email && !errors.email}
          />
        </Item>

        <Item>
          <Field
            label="Contraseña"
            name="new-password"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD}
            revealable
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => touch("password")}
            error={show("password")}
            hint={<PasswordStrength score={score} hasValue={password.length > 0} min={MIN_PASSWORD} />}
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
            onBlur={() => touch("confirm")}
            error={confirmError}
            valid={confirm.length > 0 && !errors.confirm && !errors.password}
          />
        </Item>

        <Item className="flex flex-col gap-1.5">
          <label className="group flex cursor-pointer items-start gap-3 text-[13.5px] leading-snug text-night/65">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked);
                touch("terms");
              }}
              aria-invalid={show("terms") ? true : undefined}
              aria-describedby={show("terms") ? "terms-error" : undefined}
              className="mt-0.5 size-4 shrink-0 cursor-pointer accent-night"
            />
            <span>
              Acepto los{" "}
              <Link href="/terms" target="_blank" className="font-semibold text-night underline underline-offset-2 hover:text-brand-dark">
                Términos de Servicio
              </Link>{" "}
              y el{" "}
              <Link href="/privacy" target="_blank" className="font-semibold text-night underline underline-offset-2 hover:text-brand-dark">
                Aviso de Privacidad
              </Link>
              .
            </span>
          </label>
          {show("terms") && (
            <p id="terms-error" role="alert" className="pl-7 text-[13px] font-medium text-status-rejected">
              {errors.terms}
            </p>
          )}
        </Item>

        <Item>
          <FormNotice tone="error">{error}</FormNotice>
        </Item>

        <Item>
          <SubmitButton loading={loading} loadingLabel="Creando tu cuenta…">
            Crear mi cuenta
          </SubmitButton>
        </Item>
      </form>

      <Item>
        <p className="border-t border-night/10 pt-6 text-[15px] text-night/60">
          ¿Ya eres parte de ProTareas?{" "}
          <Link
            href="/login"
            className="rounded font-semibold text-night underline decoration-brand decoration-2 underline-offset-4 transition hover:decoration-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
          >
            Ya tengo una cuenta
          </Link>
        </p>
      </Item>
    </Stagger>
  );
}
