"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

// Envoltorio genérico: aparece con fade + desplazamiento sutil cuando
// entra al viewport. Respeta prefers-reduced-motion (si el usuario lo
// pide, se muestra directo, sin animar). Se anima una sola vez.
export function Reveal({
  children,
  delay = 0,
  y = 20,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px -10% 0px" }}
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
