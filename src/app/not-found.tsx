import type { Metadata } from "next";
import Link from "next/link";
import { btnPrimary, btnSecondary } from "@/lib/ui";

export const metadata: Metadata = { title: "Página no encontrada", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-paper px-4 py-20 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-night/45">Error 404</p>
      <h1 className="mt-3 font-display text-[2.6rem] leading-none text-night sm:text-[3.2rem]">No encontramos esta página</h1>
      <p className="mt-4 max-w-md text-[15px] text-night/60">
        Puede que el enlace esté incompleto o que la página ya no exista. Revisa la dirección o vuelve al inicio.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className={btnSecondary}>
          Ir a la portada
        </Link>
        <Link href="/dashboard" className={btnPrimary}>
          Ir a mi panel
        </Link>
      </div>
    </main>
  );
}
