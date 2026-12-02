"use client";

import { useEffect, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";

export type PanelVariant = "login" | "register";
export type RoleAccent = "student" | "advisor" | null;

const EASE = [0.16, 1, 0.3, 1] as const;

// Panel visual de las páginas de acceso. Dos composiciones originales
// (no ilustraciones de personas): "archivo de proyecto" para el login y
// "mapa de conexiones" para el registro. Todo se dibuja con HTML/SVG,
// sin imágenes externas (la CSP solo permite recursos propios).
export function EditorialPanel({ variant, accent }: { variant: PanelVariant; accent: RoleAccent }) {
  const reduce = useReducedMotion();

  // Parallax ligado al puntero: solo en dispositivos con puntero fino y
  // sin reduced-motion. Los valores pasan por un spring suave.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 60, damping: 18, mass: 0.6 });

  useEffect(() => {
    if (reduce) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    function onMove(e: PointerEvent) {
      px.set(e.clientX / window.innerWidth - 0.5);
      py.set(e.clientY / window.innerHeight - 0.5);
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduce, px, py]);

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-night text-paper">
      {/* Retícula de fondo tipo plano técnico */}
      <svg className="pointer-events-none absolute inset-0 size-full text-white/[0.05]" aria-hidden="true">
        <defs>
          <pattern id="auth-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M48 0H0V48" fill="none" stroke="currentColor" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#auth-grid)" />
      </svg>
      <div className="pointer-events-none absolute -left-32 bottom-0 size-[28rem] rounded-full bg-brand/10 blur-[110px]" />

      {variant === "login" ? (
        <LoginComposition sx={sx} sy={sy} reduce={!!reduce} />
      ) : (
        <RegisterComposition sx={sx} sy={sy} reduce={!!reduce} accent={accent} />
      )}
    </div>
  );
}

/* ───────────────────────── utilidades ───────────────────────── */

function Kicker({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-paper/45">{children}</span>
  );
}

function useDepth(sx: MotionValue<number>, sy: MotionValue<number>, depth: number) {
  const x = useTransform(sx, (v) => v * depth);
  const y = useTransform(sy, (v) => v * depth);
  return { x, y };
}

function Float({
  children,
  delay = 0,
  amp = 5,
  reduce,
  className,
}: {
  children: ReactNode;
  delay?: number;
  amp?: number;
  reduce: boolean;
  className?: string;
}) {
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      animate={{ y: [0, -amp, 0] }}
      transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", delay }}
    >
      {children}
    </motion.div>
  );
}

function Headline({ reduce, children, sub }: { reduce: boolean; children: ReactNode; sub: string }) {
  return (
    <div className="relative z-10 flex flex-col gap-4">
      <motion.h2
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.15, ease: EASE }}
        className="max-w-[17ch] font-display text-[2rem] leading-[1.05] tracking-[-0.01em] text-paper sm:text-[2.6rem] xl:text-[3.25rem]"
      >
        {children}
      </motion.h2>
      <motion.p
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.3, ease: EASE }}
        className="hidden max-w-sm text-[15px] leading-relaxed text-paper/60 lg:block"
      >
        {sub}
      </motion.p>
    </div>
  );
}

/* ───────────────────────── Login ───────────────────────── */

function LoginComposition({
  sx,
  sy,
  reduce,
}: {
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  reduce: boolean;
}) {
  const far = useDepth(sx, sy, -10);
  const mid = useDepth(sx, sy, 16);
  const near = useDepth(sx, sy, 28);

  return (
    <div className="relative flex h-full flex-col justify-between gap-8 px-6 py-6 sm:px-10 lg:px-14 lg:py-12">
      <div className="relative z-10 flex items-center justify-between">
        <Kicker>Archivo · Acceso</Kicker>
        <Kicker>N.º 02</Kicker>
      </div>

      <Headline
        reduce={reduce}
        sub="Vuelve a tus proyectos, conecta con especialistas y continúa donde lo dejaste."
      >
        Las ideas avanzan cuando encuentras{" "}
        <em className="italic text-brand">el apoyo correcto.</em>
      </Headline>

      {/* Composición: solo en pantallas grandes, donde tiene espacio */}
      <div className="relative hidden min-h-[19rem] flex-1 lg:block" aria-hidden="true">
        {/* Plano técnico (capa lejana) */}
        <motion.svg
          style={far}
          viewBox="0 0 420 300"
          className="absolute -right-6 top-0 h-[85%] text-paper/25"
        >
          <motion.path
            d="M40 250 H380 M40 250 V40 M120 250 V150 H300 V250 M120 150 L210 80 L300 150"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2.2, delay: 0.5, ease: "easeInOut" }}
          />
          <path d="M120 272 H300" stroke="currentColor" strokeDasharray="3 5" />
          <path d="M120 266 V278 M300 266 V278" stroke="currentColor" />
          <text x="196" y="292" fill="currentColor" fontSize="10" fontFamily="monospace">
            180 mm
          </text>
          <circle cx="210" cy="80" r="4" fill="none" stroke="currentColor" />
          <text x="222" y="76" fill="currentColor" fontSize="10" fontFamily="monospace">
            A-1
          </text>
        </motion.svg>

        {/* Fragmento de documento académico (capa media) */}
        <motion.div style={mid} className="absolute left-0 top-2 w-[17rem] xl:w-[19rem]">
          <Float reduce={reduce} amp={4}>
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 30, rotate: -1 }}
              animate={{ opacity: 1, y: 0, rotate: -2.5 }}
              transition={{ duration: 0.9, delay: 0.45, ease: EASE }}
              className="bg-paper px-6 pb-6 pt-5 text-night shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
            >
              <div className="flex items-baseline justify-between border-b border-night/10 pb-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-night/45">
                  Cap. 3
                </span>
                <span className="font-mono text-[10px] text-night/35">p. 41</span>
              </div>
              <p className="mt-3 font-display text-xl leading-tight">Metodología</p>
              <div className="mt-3 flex flex-col gap-1.5">
                <span className="h-1.5 w-full bg-night/10" />
                <span className="h-1.5 w-[92%] bg-night/10" />
                <span className="relative h-1.5 w-[80%] bg-night/10">
                  <motion.span
                    className="absolute inset-y-[-3px] left-0 bg-brand/45"
                    initial={reduce ? { width: "70%" } : { width: 0 }}
                    animate={{ width: "70%" }}
                    transition={{ duration: 0.9, delay: 1.4, ease: "easeOut" }}
                  />
                </span>
                <span className="h-1.5 w-[88%] bg-night/10" />
                <span className="h-1.5 w-[55%] bg-night/10" />
              </div>
              <p className="mt-4 font-mono text-[10px] text-night/45">¹ Muestra: n = 248 encuestas</p>
            </motion.div>
          </Float>
        </motion.div>

        {/* Visualización estadística (capa cercana) */}
        <motion.div style={near} className="absolute bottom-6 right-4 w-[15rem] xl:right-10">
          <Float reduce={reduce} amp={6} delay={1.5}>
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0, rotate: 2 }}
              transition={{ duration: 0.9, delay: 0.7, ease: EASE }}
              className="border border-white/10 bg-night-soft/95 p-4 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] backdrop-blur"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/45">
                  Correlación
                </span>
                <span className="font-mono text-xs text-brand">r = 0.82</span>
              </div>
              <svg viewBox="0 0 200 110" className="mt-3 w-full">
                <path d="M10 100 H195 M10 100 V5" stroke="rgba(250,247,242,0.2)" />
                {[
                  [24, 88], [36, 80], [48, 84], [58, 70], [70, 72], [82, 60], [94, 62],
                  [104, 50], [118, 52], [128, 40], [142, 42], [154, 30], [168, 26], [182, 18],
                ].map(([cx, cy], i) => (
                  <motion.circle
                    key={i}
                    cx={cx}
                    cy={cy}
                    r="2.6"
                    fill="#faf7f2"
                    fillOpacity="0.7"
                    initial={reduce ? false : { opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 1 + i * 0.04, duration: 0.3 }}
                  />
                ))}
                <motion.path
                  d="M14 94 L190 16"
                  stroke="#4fb8e8"
                  strokeWidth="2"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1, delay: 1.7, ease: "easeOut" }}
                />
              </svg>
            </motion.div>
          </Float>
        </motion.div>

        {/* Mensaje breve de proyecto */}
        <motion.div
          initial={reduce ? false : { opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 1.2, ease: EASE }}
          className="absolute bottom-0 left-2 flex items-center gap-2.5 border-l-2 border-brand bg-white/[0.04] py-2 pl-3 pr-4"
        >
          <span className="relative flex size-2">
            {!reduce && (
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
            )}
            <span className="relative inline-flex size-2 rounded-full bg-brand" />
          </span>
          <span className="text-[13px] text-paper/80">Tu asesor dejó una nota en el capítulo 3</span>
        </motion.div>
      </div>

      <div className="relative z-10 hidden items-center justify-between border-t border-white/10 pt-5 lg:flex">
        <Kicker>Investigación · Estadística · Ingeniería · Diseño</Kicker>
        <Kicker>Desde 2023</Kicker>
      </div>
    </div>
  );
}

/* ───────────────────────── Registro ───────────────────────── */

const CURVE = "M70 190 C 160 190, 170 50, 230 50 S 300 190, 390 190";

const FLOW = [
  { n: "01", t: "Cuéntanos qué necesitas" },
  { n: "02", t: "Encuentra el apoyo adecuado" },
  { n: "03", t: "Trabaja con un asesor especializado" },
  { n: "04", t: "Recibe y revisa tus entregables" },
];

function RegisterComposition({
  sx,
  sy,
  reduce,
  accent,
}: {
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  reduce: boolean;
  accent: RoleAccent;
}) {
  const mid = useDepth(sx, sy, 14);
  const near = useDepth(sx, sy, -18);

  const studentOn = accent !== "advisor";
  const advisorOn = accent !== "student";

  return (
    <div className="relative flex h-full flex-col justify-between gap-8 px-6 py-6 sm:px-10 lg:px-14 lg:py-12">
      <div className="relative z-10 flex items-center justify-between">
        <Kicker>Índice · Nuevo proyecto</Kicker>
        <Kicker>N.º 01</Kicker>
      </div>

      <Headline
        reduce={reduce}
        sub="Estudiantes con ideas y asesores con experiencia, en el mismo lugar desde el primer paso."
      >
        Un buen proyecto comienza con las{" "}
        <em className="italic text-brand">conexiones correctas.</em>
      </Headline>

      {/* Mapa de conexiones: SVG y nodos comparten el mismo lienzo con
          proporción fija, así los extremos de la curva caen en los nodos. */}
      <div className="relative hidden flex-1 items-center lg:flex" aria-hidden="true">
        <motion.span
          style={near}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.6, duration: 0.8 }}
          className="pointer-events-none absolute -top-4 right-0 font-display text-[7rem] italic leading-none text-white/[0.05]"
        >
          &amp;
        </motion.span>

        <motion.div style={mid} className="relative aspect-[460/240] w-full">
          <svg viewBox="0 0 460 240" className="absolute inset-0 size-full">
            <path d={CURVE} fill="none" stroke="rgba(250,247,242,0.08)" strokeWidth="14" />
            <motion.path
              d={CURVE}
              fill="none"
              stroke="#4fb8e8"
              strokeOpacity="0.75"
              strokeWidth="1.5"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.8, delay: 0.5, ease: "easeInOut" }}
            />
            {/* Pulso que recorre la conexión */}
            {!reduce && (
              <circle r="3.5" fill="#4fb8e8">
                <animateMotion dur="5s" repeatCount="indefinite" path={CURVE} />
              </circle>
            )}
            <circle cx="230" cy="50" r="5" fill="#0b2236" stroke="#faf7f2" strokeOpacity="0.6" />
            <text x="230" y="28" textAnchor="middle" fill="rgba(250,247,242,0.5)" fontSize="10" fontFamily="monospace" letterSpacing="2">
              PROYECTO
            </text>
          </svg>

          <Node label="Estudiante" caption="Tiene la idea" on={studentOn} className="left-[15.2%] top-[79.2%]" reduce={reduce} delay={0.6} />
          <Node label="Asesor" caption="Tiene la experiencia" on={advisorOn} className="left-[84.8%] top-[79.2%]" reduce={reduce} delay={0.8} />
        </motion.div>
      </div>

      <motion.ol
        initial={reduce ? false : "hidden"}
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.9 } } }}
        className="relative z-10 hidden grid-cols-2 gap-x-8 gap-y-3 border-t border-white/10 pt-5 lg:grid"
      >
        {FLOW.map((s) => (
          <motion.li
            key={s.n}
            variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } }}
            className="flex items-baseline gap-3"
          >
            <span className="font-mono text-[11px] text-brand">{s.n}</span>
            <span className="text-[13px] text-paper/65">{s.t}</span>
          </motion.li>
        ))}
      </motion.ol>
    </div>
  );
}

function Node({
  label,
  caption,
  on,
  className,
  reduce,
  delay,
}: {
  label: string;
  caption: string;
  on: boolean;
  className: string;
  reduce: boolean;
  delay: number;
}) {
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: on ? 1 : 0.55, y: 0, scale: on ? 1 : 0.96 }}
      transition={{ duration: 0.5, delay: reduce ? 0 : delay, ease: EASE }}
      className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap border bg-night-soft px-4 py-3 transition-colors duration-300 ${
        on ? "border-brand/60" : "border-white/10"
      } ${className}`}
    >
      <p className="font-display text-lg leading-none text-paper">{label}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/45">{caption}</p>
    </motion.div>
  );
}
