import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Star } from "lucide-react";
import { Eyebrow, Page } from "@/components/dashboard/ui";
import { createClient } from "@/lib/supabase/server";
import { AdvisorProfileForm } from "@/components/AdvisorProfileForm";
import { WhatsAppSettingsForm } from "@/components/WhatsAppSettingsForm";

export const metadata: Metadata = { title: "Perfil profesional" };

export default async function ProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "advisor") {
    redirect("/dashboard");
  }

  const { data: advisorProfile } = await supabase
    .from("advisor_profiles")
    .select("subjects, bio, hourly_rate, rating_avg")
    .eq("user_id", user.id)
    .single();

  const { data: notificationSettings } = await supabase
    .from("notification_settings")
    .select("whatsapp_phone, notify_new_tasks")
    .eq("user_id", user.id)
    .maybeSingle();

  const { count: reviewCount } = await supabase
    .from("reviews")
    .select("id", { count: "exact", head: true })
    .eq("advisor_id", user.id);

  return (
    <Page>
      <div className="grid gap-10 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-14">
        <aside className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
          <div>
            <Eyebrow>Perfil profesional</Eyebrow>
            <h2 className="mt-2 font-display text-[2.6rem] leading-none text-night">Así te ven los estudiantes</h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-night/60">
              Tus materias, descripción, tarifa y calificación aparecen junto a cada propuesta que envías.
            </p>
          </div>
          <div className="rounded-md bg-night p-5 text-paper">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-paper/45">Calificación</p>
            {advisorProfile?.rating_avg ? (
              <p className="mt-2 flex items-center gap-2 font-display text-[2.6rem] leading-none">
                <Star className="size-6 fill-status-pending text-status-pending" />
                {Number(advisorProfile.rating_avg).toFixed(1)}
              </p>
            ) : (
              <p className="mt-2 font-display text-2xl leading-tight">Aún sin calificaciones</p>
            )}
            <p className="mt-1 text-[13px] text-paper/55">
              {reviewCount ?? 0} {reviewCount === 1 ? "calificación" : "calificaciones"} de estudiantes
            </p>
          </div>
          <div className="rounded-md border border-night/10 bg-white/60 p-4 text-[13px] leading-relaxed text-night/65">
            <p className="font-semibold text-night">Cómo funcionan las calificaciones</p>
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-4">
              <li>Cuando el estudiante aprueba tu entrega, puede calificarte de 1 a 5 estrellas y dejar un comentario.</li>
              <li>Tu calificación es el promedio de todas las que recibas y no se puede editar ni borrar.</li>
              <li>Aparece junto a cada propuesta que envías y, si eres el mejor calificado entre las propuestas de una solicitud, el estudiante lo ve destacado al compararlas.</li>
            </ul>
          </div>
          <div className="rounded-md border border-night/10 bg-white/60 p-4 text-[13px] leading-relaxed text-night/65">
            <p className="font-semibold text-night">Para enviar propuestas</p>
            <p className="mt-1">Necesitas al menos una materia y una descripción de 30 caracteres. ProTareas cobra 10 % de comisión sobre el precio de cada propuesta pagada; recibes el resto por transferencia cuando el estudiante aprueba la entrega.</p>
          </div>
          <p className="text-[12.5px] leading-relaxed text-night/45">
            Tu nombre se edita en Configuración. La plataforma todavía no maneja foto, portafolio ni lista de herramientas: puedes mencionarlos en tu descripción.
          </p>
        </aside>

        <div className="flex min-w-0 flex-col gap-8">
          <AdvisorProfileForm
            userId={user.id}
            initialSubjects={advisorProfile?.subjects?.join(", ") ?? ""}
            initialBio={advisorProfile?.bio ?? ""}
            initialHourlyRate={advisorProfile?.hourly_rate?.toString() ?? ""}
          />
          <div id="whatsapp" className="scroll-mt-24">
            <WhatsAppSettingsForm
              userId={user.id}
              initialPhone={notificationSettings?.whatsapp_phone ?? ""}
              initialEnabled={notificationSettings?.notify_new_tasks ?? true}
            />
          </div>
        </div>
      </div>
    </Page>
  );
}
