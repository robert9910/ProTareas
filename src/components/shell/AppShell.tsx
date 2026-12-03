"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useStoredValue } from "./useStoredValue";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ShellData } from "@/lib/dashboard/notifications";
import type { ShellRole } from "./nav";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export type ShellUser = { name: string | null; email: string; role: ShellRole };

const COLLAPSE_KEY = "pt:sidebar-collapsed";

export function AppShell({ user, data, children }: { user: ShellUser; data: ShellData; children: ReactNode }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  // Preferencia de escritorio guardada por dispositivo.
  const [stored, store] = useStoredValue(COLLAPSE_KEY);
  const collapsed = stored === "1";
  const [drawer, setDrawer] = useState(false);
  const [drawerPath, setDrawerPath] = useState(pathname);

  // Cierra el cajón al navegar (ajuste de estado durante el render).
  if (drawerPath !== pathname) {
    setDrawerPath(pathname);
    setDrawer(false);
  }

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawer]);

  function toggleCollapsed() {
    store(collapsed ? "0" : "1");
  }

  return (
    <div className="flex min-h-[100svh] bg-paper text-night">
      <a
        href="#contenido"
        className="sr-only z-50 bg-night px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Saltar al contenido
      </a>

      {/* Escritorio */}
      <motion.div
        animate={{ width: collapsed ? 76 : 252 }}
        transition={reduce ? { duration: 0 } : { duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="sticky top-0 hidden h-[100svh] shrink-0 lg:block"
        style={{ width: 252 }}
      >
        <Sidebar user={user} badges={data.badges} collapsed={collapsed} onToggle={toggleCollapsed} />
      </motion.div>

      {/* Móvil / tablet: cajón */}
      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navegación">
            <motion.button
              aria-label="Cerrar menú"
              className="absolute inset-0 bg-night/50 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.div
              className="absolute inset-y-0 left-0 w-[min(86vw,300px)] shadow-2xl"
              initial={reduce ? { opacity: 0 } : { x: "-100%" }}
              animate={reduce ? { opacity: 1 } : { x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: "-100%" }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <Sidebar user={user} badges={data.badges} collapsed={false} onClose={() => setDrawer(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={user} data={data} onMenu={() => setDrawer(true)} />
        <main id="contenido" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
