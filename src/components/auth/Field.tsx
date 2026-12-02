"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Eye, EyeOff } from "lucide-react";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "placeholder"> & {
  label: string;
  error?: string | null;
  valid?: boolean;
  hint?: ReactNode;
  revealable?: boolean;
};

// Campo con etiqueta flotante: la etiqueta vive dentro del campo y sube
// al enfocar o cuando ya hay texto (via :placeholder-shown, sin JS). El
// subrayado inferior se dibuja al enfocar. Errores con aria-describedby.
export function Field({
  label,
  error,
  valid,
  hint,
  revealable,
  type = "text",
  id: idProp,
  ...rest
}: FieldProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const [shown, setShown] = useState(false);
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  const inputType = revealable ? (shown ? "text" : "password") : type;

  return (
    <div className="flex flex-col gap-1.5">
      <div
        className={`group relative border-b-2 bg-white/70 transition-colors duration-200 focus-within:bg-white ${
          error ? "border-status-rejected" : "border-night/15 hover:border-night/30"
        }`}
      >
        <input
          id={id}
          type={inputType}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="peer block w-full bg-transparent px-3 pb-2 pt-6 text-[15px] text-night outline-none [&:-webkit-autofill]:[transition:background-color_9999s]"
          style={{ paddingRight: revealable ? "5.25rem" : valid ? "2.5rem" : undefined }}
          {...rest}
        />
        <label
          htmlFor={id}
          className="pointer-events-none absolute left-3 top-1/2 origin-left -translate-y-1/2 text-[15px] text-night/50 transition-all duration-200 ease-out peer-focus:top-2.5 peer-focus:translate-y-0 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:uppercase peer-focus:tracking-[0.12em] peer-focus:text-brand-dark peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-semibold peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[0.12em]"
        >
          {label}
        </label>
        {/* Trazo de enfoque */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-0.5 left-0 h-0.5 w-full origin-left scale-x-0 transition-transform duration-300 ease-out peer-focus:scale-x-100 ${
            error ? "bg-status-rejected" : "bg-brand-dark"
          }`}
        />

        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          <AnimatePresence>
            {valid && !error && (
              <motion.span
                key="ok"
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
                className="flex size-5 items-center justify-center rounded-full bg-status-completed/15 text-status-completed"
                aria-hidden="true"
              >
                <Check className="size-3.5" strokeWidth={3} />
              </motion.span>
            )}
          </AnimatePresence>
          {revealable && (
            <button
              type="button"
              onClick={() => setShown((s) => !s)}
              aria-label={shown ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={shown}
              aria-controls={id}
              className="flex items-center gap-1 rounded px-1.5 py-1 text-xs font-semibold text-night/50 transition hover:text-night focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
            >
              {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              <span className="hidden sm:inline">{shown ? "Ocultar" : "Mostrar"}</span>
            </button>
          )}
        </div>
      </div>

      {hint && (
        <div id={`${id}-hint`} className="text-[13px] text-night/50">
          {hint}
        </div>
      )}

      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            key="error"
            id={`${id}-error`}
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="text-[13px] font-medium text-status-rejected"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
