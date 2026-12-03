import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getViewer } from "@/lib/viewer";
import { Eyebrow, Page } from "@/components/dashboard/ui";
import { NameForm } from "@/components/dashboard/NameForm";

export const metadata: Metadata = { title: "Configuración" };

export default async function SettingsPage() {
  const viewer = await getViewer();
  if (viewer.isAdmin) redirect("/admin/payments");

  const row = "flex flex-col gap-1 border-b border-night/10 py-6 sm:flex-row sm:gap-10";

  return (
    <Page>
      <div className="mb-6 max-w-2xl">
        <Eyebrow>Cuenta</Eyebrow>
        <h2 className="mt-2 font-display text-[2.6rem] leading-none text-night sm:text-[3.2rem]">Configuración</h2>
      </div>

      <div className="max-w-3xl border-t border-night/10">
        <section className={row}>
          <div className="sm:w-56">
            <p className="font-semibold text-night">Tu nombre</p>
            <p className="text-[13px] text-night/55">Se usa para saludarte en tu panel.</p>
          </div>
          <div className="flex-1">
            <NameForm initialName={viewer.fullName ?? ""} />
          </div>
        </section>

        <section className={row}>
          <div className="sm:w-56">
            <p className="font-semibold text-night">Correo electrónico</p>
            <p className="text-[13px] text-night/55">Con él inicias sesión.</p>
          </div>
          <p className="flex-1 text-[15px] text-night">{viewer.email}</p>
        </section>

        <section className={row}>
          <div className="sm:w-56">
            <p className="font-semibold text-night">Contraseña</p>
            <p className="text-[13px] text-night/55">Elige una nueva en cualquier momento.</p>
          </div>
          <div className="flex-1">
            <Link href="/reset-password" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand-dark hover:underline">
              Cambiar contraseña
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>

        {viewer.role === "advisor" && (
          <section className={row}>
            <div className="sm:w-56">
              <p className="font-semibold text-night">Perfil y avisos</p>
              <p className="text-[13px] text-night/55">Especialidades, descripción, tarifa y WhatsApp.</p>
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <Link href="/profile" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand-dark hover:underline">
                Editar perfil profesional
                <ArrowRight className="size-4" />
              </Link>
              <Link href="/profile#whatsapp" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand-dark hover:underline">
                Avisos por WhatsApp
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </section>
        )}
      </div>
    </Page>
  );
}
