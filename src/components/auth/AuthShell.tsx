"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { EditorialPanel, type PanelVariant, type RoleAccent } from "./EditorialPanel";

// El rol elegido en el registro "enciende" su nodo en el panel visual.
const AccentContext = createContext<(r: RoleAccent) => void>(() => {});
export const useSetAuthAccent = () => useContext(AccentContext);

const EASE = [0.16, 1, 0.3, 1] as const;

// Estructura compartida de /login, /register, /forgot-password y
// /reset-password. Al vivir en el layout del grupo (auth), el panel no
// se desmonta al navegar entre login y registro: cambia de lado con una
// transición de layout y solo el formulario se reemplaza.
export function AuthShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [accent, setAccent] = useState<RoleAccent>(null);

  // El layout persiste entre rutas, así que Next desplaza la vista hasta
  // el segmento que cambió (el formulario) y ocultaría el encabezado.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  const variant: PanelVariant = pathname.startsWith("/register") ? "register" : "login";
  const panelRight = variant === "register";
  const layoutTransition = reduce ? { duration: 0 } : { duration: 0.7, ease: EASE };

  return (
    <AccentContext.Provider value={setAccent}>
      <div
        className={`flex min-h-[100svh] flex-col bg-paper lg:flex-row ${
          panelRight ? "lg:flex-row-reverse" : ""
        }`}
      >
        <motion.aside
          layout="position"
          transition={layoutTransition}
          className="relative lg:sticky lg:top-0 lg:h-[100svh] lg:w-[46%] xl:w-[48%]"
        >
          <EditorialPanel variant={variant} accent={variant === "register" ? accent : null} />
        </motion.aside>

        <motion.div layout="position" transition={layoutTransition} className="flex flex-1 flex-col">
          <header className="flex items-center justify-between px-5 pt-5 sm:px-10 sm:pt-8">
            <Link
              href="/"
              className="flex items-center gap-2 rounded text-lg font-extrabold tracking-tight text-night focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-dark"
            >
              <Image src="/logo-mark.png" alt="" width={36} height={36} className="size-9" priority />
              ProTareas
            </Link>
            <Link
              href="/"
              className="group flex items-center gap-1.5 rounded text-sm font-medium text-night/55 transition hover:text-night focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-dark"
            >
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
              <span className="hidden sm:inline">Volver al inicio</span>
              <span className="sm:hidden">Inicio</span>
            </Link>
          </header>

          <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10 lg:py-14">
            {/* key: al cambiar de ruta el contenedor se vuelve a montar y entra
                desde el lado opuesto al panel. */}
            <motion.div
              key={pathname}
              initial={reduce ? false : { opacity: 0, x: panelRight ? 24 : -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="w-full max-w-[27rem]"
            >
              {children}
            </motion.div>
          </main>
        </motion.div>
      </div>
    </AccentContext.Provider>
  );
}
