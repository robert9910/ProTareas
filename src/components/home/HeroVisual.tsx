"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Star, TrendingUp } from "lucide-react";

// Composición editorial del hero: fragmentos reales de la interfaz de
// ProTareas (tarjeta de tarea, calificación) combinados con elementos
// gráficos originales (barras, trazos tipo plano técnico) en capas con
// profundidad y un parallax sutil al hacer scroll. Nada aquí es una
// captura inventada de un software externo.
export function HeroVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });

  const yBack = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 60]);
  const yFront = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -40]);

  return (
    <div ref={ref} className="relative mx-auto aspect-[4/5] w-full max-w-md sm:aspect-square">
      {/* Trazos tipo plano técnico, capa de fondo */}
      <motion.svg
        style={{ y: yBack }}
        viewBox="0 0 400 400"
        className="absolute inset-0 size-full text-white/10"
        aria-hidden="true"
      >
        <rect x="16" y="16" width="368" height="368" rx="24" fill="none" stroke="currentColor" strokeWidth="1" />
        <path d="M16 110 H384 M16 220 H384" stroke="currentColor" strokeWidth="1" strokeDasharray="2 6" />
        <path d="M110 16 V384 M280 16 V384" stroke="currentColor" strokeWidth="1" strokeDasharray="2 6" />
        <circle cx="110" cy="110" r="3" fill="currentColor" />
        <circle cx="280" cy="220" r="3" fill="currentColor" />
      </motion.svg>

      {/* Numeral editorial grande, capa media */}
      <motion.span
        style={{ y: yBack }}
        className="pointer-events-none absolute -left-2 top-6 select-none font-serif text-[7rem] font-bold italic leading-none text-white/10 sm:text-[9rem]"
        aria-hidden="true"
      >
        01
      </motion.span>

      {/* Tarjeta de tarea real (mismo lenguaje visual que /tasks/[id]) */}
      <motion.div
        initial={reduce ? undefined : { opacity: 0, y: 24, rotate: -2 }}
        animate={{ opacity: 1, y: 0, rotate: -3 }}
        transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
        style={{ y: yFront }}
        className="absolute left-0 top-10 w-64 rounded-2xl border border-white/10 bg-white p-5 shadow-2xl shadow-black/30 sm:top-16 sm:w-72"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wide text-ink/40">Tu proyecto</span>
          <span className="rounded-full bg-status-open/15 px-2 py-0.5 text-xs font-semibold text-brand-dark">
            Abierta
          </span>
        </div>
        <p className="mt-2 font-bold text-ink">Análisis estadístico en SPSS, capítulo 4</p>
        <p className="mt-1 text-sm text-ink/50">Presupuesto $450 · Entrega el jueves</p>
      </motion.div>

      {/* Gráfica de barras original (no es captura de ningún software) */}
      <motion.div
        initial={reduce ? undefined : { opacity: 0, y: 24, rotate: 3 }}
        animate={{ opacity: 1, y: 0, rotate: 4 }}
        transition={{ duration: 0.7, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
        style={{ y: yFront }}
        className="absolute bottom-24 right-0 w-52 rounded-2xl border border-white/10 bg-white p-5 shadow-2xl shadow-black/30 sm:w-60"
      >
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink/40">
          <TrendingUp className="size-3.5" />
          Avance del proyecto
        </div>
        <div className="mt-3 flex h-16 items-end gap-1.5">
          {[40, 65, 50, 85, 70, 95].map((h, i) => (
            <span
              key={i}
              className="flex-1 rounded-t bg-brand/70 last:bg-brand"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </motion.div>

      {/* Calificación, elemento auténtico de la plataforma */}
      <motion.div
        initial={reduce ? undefined : { opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="absolute bottom-0 left-6 flex items-center gap-2 rounded-xl border border-white/10 bg-night-soft px-3 py-2 text-sm shadow-lg shadow-black/30 sm:left-10"
      >
        <div className="flex">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="size-3.5 fill-status-pending text-status-pending" />
          ))}
        </div>
        <span className="font-semibold text-paper">4.9 de asesores reales</span>
      </motion.div>
    </div>
  );
}
