"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BellRing, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizePhone } from "@/lib/phone";
import { btnPrimary, inputClass, card } from "@/lib/ui";

export function WhatsAppSettingsForm({
  userId,
  initialPhone,
  initialEnabled,
  audience = "advisor",
}: {
  userId: string;
  initialPhone: string;
  initialEnabled: boolean;
  /** advisor: avisos de tareas nuevas; student: avisos de propuestas recibidas. */
  audience?: "advisor" | "student";
}) {
  const student = audience === "student";
  const router = useRouter();
  const [phone, setPhone] = useState(initialPhone);
  const [enabled, setEnabled] = useState(initialEnabled);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    const normalized = phone.trim() ? normalizePhone(phone) : null;
    if (phone.trim() && !normalized) {
      setError("Escribe un número válido de 10 dígitos (o con lada internacional).");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: upsertError } = await supabase.from("notification_settings").upsert(
      {
        user_id: userId,
        whatsapp_phone: normalized,
        ...(student ? { notify_proposals: enabled } : { notify_new_tasks: enabled }),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    setLoading(false);

    if (upsertError) {
      setError("No pudimos guardar tus avisos. Inténtalo de nuevo.");
      return;
    }

    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className={`flex flex-col gap-4 ${card}`}>
      <div className="flex items-center gap-2">
        <BellRing className="size-5 text-brand-dark" />
        <h3 className="font-display text-[1.7rem] leading-none text-night">Avisos por WhatsApp</h3>
      </div>
      <p className="text-sm text-night/60">
        {student
          ? "Te mandamos un mensaje cada vez que recibes una propuesta, para que no se te pase aunque no estés en la página. Tu número no se muestra a los asesores."
          : "Te mandamos un mensaje cada vez que un estudiante publica una tarea nueva, para que seas de los primeros en enviar propuesta. Tu número no se muestra a los estudiantes."}
      </p>

      <div className="flex flex-col gap-1">
        <label htmlFor="whatsapp" className="text-sm font-semibold text-night">
          Número de WhatsApp
        </label>
        <input
          id="whatsapp"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="646 123 4567"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={inputClass}
        />
        <p className="text-xs text-night/40">10 dígitos. Si no es de México, inclúyele la lada del país.</p>
      </div>

      <label className="flex items-center gap-2 text-sm text-night/80">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="size-4 accent-brand"
        />
        <span>{student ? "Quiero recibir avisos de propuestas nuevas" : "Quiero recibir avisos de tareas nuevas"}</span>
      </label>

      {error && <p role="alert" className="text-sm font-medium text-status-rejected">{error}</p>}
      {saved && <p className="text-sm font-medium text-status-completed">Preferencias guardadas.</p>}

      <button type="submit" disabled={loading} className={btnPrimary}>
        <Save className="size-4" />
        {loading ? "Guardando..." : "Guardar avisos"}
      </button>
    </form>
  );
}
