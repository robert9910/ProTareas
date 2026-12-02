"use client";

import { motion, useReducedMotion } from "motion/react";

const STEPS = [
  "Cuéntanos qué necesitas",
  "Encuentra el apoyo adecuado",
  "Trabaja con un asesor especializado",
  "Recibe y revisa tus entregables",
];

export function HowItWorks() {
  const reduce = useReducedMotion();

  return (
    <div className="relative mx-auto max-w-4xl">
      {/* Línea conectora: se "dibuja" al entrar en vista, no es un adorno fijo */}
      <svg
        viewBox="0 0 800 2"
        preserveAspectRatio="none"
        className="absolute left-0 right-0 top-[1.1rem] hidden h-0.5 w-full text-stone-soft md:block"
        aria-hidden="true"
      >
        <motion.line
          x1="0"
          y1="1"
          x2="800"
          y2="1"
          stroke="currentColor"
          strokeWidth="2"
          initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.1, ease: "easeInOut" }}
        />
      </svg>

      <ol className="relative grid gap-10 md:grid-cols-4 md:gap-6">
        {STEPS.map((step, i) => (
          <motion.li
            key={step}
            initial={reduce ? undefined : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10%" }}
            transition={{ duration: 0.5, delay: i * 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-3 md:items-center md:text-center"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-night bg-paper text-sm font-extrabold text-night">
              {i + 1}
            </span>
            <p className="max-w-[16ch] font-semibold text-night">{step}</p>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
