"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const LINKS = [
  { href: "#especialidades", label: "Especialidades" },
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#asesores", label: "Para asesores" },
  { href: "#preguntas", label: "Preguntas" },
];

// Menú de la portada para pantallas angostas (en escritorio se ve la barra).
export function LandingMenu({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!panel.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="menu-portada"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        className="flex size-11 items-center justify-center rounded-lg text-night transition hover:bg-stone-soft/50 focus-visible:outline-2 focus-visible:outline-brand-dark"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      {open && (
        <div
          id="menu-portada"
          ref={panel}
          className="absolute inset-x-0 top-full border-b border-stone-soft bg-paper px-4 pb-4 pt-2 shadow-lg"
        >
          <nav aria-label="Secciones de la portada" className="mx-auto flex max-w-6xl flex-col">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center border-b border-stone-soft/70 text-[15px] font-semibold text-night"
              >
                {l.label}
              </a>
            ))}
            {!signedIn && (
              <Link href="/login" className="flex min-h-11 items-center text-[15px] font-semibold text-brand-dark">
                Iniciar sesión
              </Link>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
