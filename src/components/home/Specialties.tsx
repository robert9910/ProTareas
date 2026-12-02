"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { BookOpen, ChartColumnBig, Compass, Palette } from "lucide-react";
import { Reveal } from "@/components/home/Reveal";

// Lista de herramientas por especialidad. Edítala aquí si alguna no
// corresponde a lo que realmente ofreces hoy — no confirmado contigo
// todavía cuáles de estas son servicios reales vs. aspiracionales.
const SPECIALTIES = [
  {
    id: "investigacion",
    icon: BookOpen,
    title: "Investigación",
    text: "Tesis, tesinas, protocolos, ensayos y proyectos académicos.",
    tools: ["Tesis", "Tesinas", "Protocolos", "Ensayos", "Revisión bibliográfica"],
    size: "tall",
  },
  {
    id: "estadistica",
    icon: ChartColumnBig,
    title: "Estadística",
    text: "Análisis de datos con el software que tu proyecto necesite.",
    tools: ["SPSS", "Minitab", "Jamovi", "Excel", "Python", "R", "Power BI"],
    size: "short",
  },
  {
    id: "ingenieria",
    icon: Compass,
    title: "Ingeniería",
    text: "Modelado, simulación y documentación técnica.",
    tools: ["SolidWorks", "AutoCAD", "ProModel", "Modelado", "Simulación"],
    size: "short",
  },
  {
    id: "diseno",
    icon: Palette,
    title: "Diseño",
    text: "Comunicación visual para tus entregas y presentaciones.",
    tools: ["Photoshop", "Edición", "Presentaciones"],
    size: "tall",
  },
];

export function Specialties({ exploreHref }: { exploreHref: string }) {
  const reduce = useReducedMotion();

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {SPECIALTIES.map((s, i) => (
        <motion.div
          key={s.id}
          initial={reduce ? undefined : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10%" }}
          transition={{ duration: 0.55, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
          whileHover={reduce ? undefined : { y: -6 }}
          className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-stone-soft bg-white p-7 shadow-sm transition-shadow hover:shadow-xl hover:shadow-night/5 ${
            s.size === "tall" ? "lg:mt-0" : "lg:mt-8"
          }`}
        >
          <span
            className="pointer-events-none absolute -right-4 -top-6 select-none font-serif text-8xl font-bold italic text-night/[0.04] transition group-hover:text-brand/10"
            aria-hidden="true"
          >
            {String(i + 1).padStart(2, "0")}
          </span>

          <div className="relative flex flex-col gap-4">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-night text-paper transition group-hover:bg-brand group-hover:text-night">
              <s.icon className="size-5" />
            </span>
            <div>
              <h3 className="text-xl font-extrabold tracking-tight text-night">{s.title}</h3>
              <p className="mt-2 text-sm text-night/60">{s.text}</p>
            </div>
          </div>

          <div className="relative mt-6 flex flex-wrap gap-1.5">
            {s.tools.map((tool) => (
              <span
                key={tool}
                className="rounded-full border border-stone-soft bg-paper px-2.5 py-1 text-xs font-medium text-night/60"
              >
                {tool}
              </span>
            ))}
          </div>
        </motion.div>
      ))}

      <Reveal className="sm:col-span-2 lg:col-span-4">
        <p className="mt-2 text-center text-sm text-night/50">
          ¿No ves tu materia o herramienta?{" "}
          <Link href={exploreHref} className="font-semibold text-brand-dark hover:underline">
            Publica tu proyecto
          </Link>{" "}
          de todas formas — seguramente tenemos un asesor para eso.
        </p>
      </Reveal>
    </div>
  );
}
