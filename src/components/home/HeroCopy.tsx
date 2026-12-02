"use client";

import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowRight } from "lucide-react";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

export function HeroCopy({ primaryHref }: { primaryHref: string }) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={reduce ? "show" : "hidden"}
      animate="show"
      variants={container}
      className="flex flex-col gap-7"
    >
      <motion.h1
        variants={item}
        className="max-w-xl text-4xl font-extrabold leading-[1.05] tracking-tight text-paper sm:text-5xl lg:text-6xl"
      >
        Las grandes ideas necesitan{" "}
        <span className="relative inline-block whitespace-nowrap text-brand">
          el apoyo correcto
          <svg
            viewBox="0 0 300 20"
            className="absolute -bottom-1 left-0 w-full text-brand/60"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <motion.path
              d="M2 14 C 80 4, 220 4, 298 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, delay: 0.9, ease: "easeOut" }}
            />
          </svg>
          .
        </span>
      </motion.h1>

      <motion.p variants={item} className="max-w-md text-lg text-paper/70">
        Conecta con asesores especializados y lleva tus tareas, investigaciones y proyectos al
        siguiente nivel.
      </motion.p>

      <motion.div variants={item} className="flex flex-wrap items-center gap-4">
        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
          <Link
            href={primaryHref}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-6 py-3 text-base font-semibold text-night shadow-lg shadow-brand/20 transition hover:bg-brand/90"
          >
            Solicitar asesoría
            <ArrowRight className="size-4" />
          </Link>
        </motion.div>
        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
          <a
            href="#especialidades"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-6 py-3 text-base font-semibold text-paper transition hover:bg-white/10"
          >
            Explorar especialidades
          </a>
        </motion.div>
      </motion.div>

      <motion.p variants={item} className="text-sm font-medium text-paper/50">
        Asesoría académica · Análisis estadístico · Ingeniería · Diseño
      </motion.p>
    </motion.div>
  );
}
