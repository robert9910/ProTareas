"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-20">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-status-rejected">Algo salió mal</p>
      <h2 className="mt-3 font-display text-[2.6rem] leading-none text-night">No pudimos cargar esta sección.</h2>
      <p className="mt-3 text-[15px] text-night/60">
        Puede ser un problema momentáneo de conexión. Intenta de nuevo; si sigue pasando, escríbenos desde Ayuda y soporte.
      </p>
      <div className="mt-8 flex gap-3">
        <button
          onClick={reset}
          className="inline-flex h-11 items-center gap-2 rounded-md bg-night px-5 text-[14px] font-semibold text-paper hover:bg-night-soft"
        >
          <RotateCcw className="size-4" />
          Reintentar
        </button>
        <Link href="/dashboard" className="inline-flex h-11 items-center rounded-md border border-night/15 px-5 text-[14px] font-semibold text-night hover:bg-white">
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
