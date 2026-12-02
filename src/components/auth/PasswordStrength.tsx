"use client";

import { motion } from "motion/react";
import { PASSWORD_LABELS } from "@/lib/auth-errors";

const COLORS = ["#ef4444", "#ef4444", "#f59e0b", "#4fb8e8", "#22c55e"];

// Cuatro segmentos que se llenan según la puntuación (0–4).
export function PasswordStrength({ score, hasValue, min }: { score: number; hasValue: boolean; min: number }) {
  return (
    <div className="flex flex-col gap-1.5 pt-0.5">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className="relative h-1 flex-1 overflow-hidden bg-night/10">
            <motion.span
              className="absolute inset-0 origin-left"
              style={{ backgroundColor: COLORS[score] }}
              initial={false}
              animate={{ scaleX: hasValue && score >= i ? 1 : 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </span>
        ))}
      </div>
      <p aria-live="polite" className="flex justify-between text-[12.5px]">
        <span>
          {hasValue ? (
            <>
              Seguridad: <strong className="font-semibold text-night/75">{PASSWORD_LABELS[score]}</strong>
            </>
          ) : (
            `Mínimo ${min} caracteres. Mezcla mayúsculas, números y símbolos.`
          )}
        </span>
      </p>
    </div>
  );
}
