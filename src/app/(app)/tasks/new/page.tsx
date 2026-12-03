"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Paperclip, PlusCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { btnPrimary, inputClass, card } from "@/lib/ui";

export default function NewTaskPage() {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (file && file.size > 15 * 1024 * 1024) {
      setError("El archivo no puede pesar más de 15 MB.");
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Debes iniciar sesión.");
      setLoading(false);
      return;
    }

    const { data: task, error: insertError } = await supabase
      .from("tasks")
      .insert({
        student_id: user.id,
        subject,
        description,
        budget: budget ? Number(budget) : null,
        due_date: dueDate || null,
      })
      .select("id")
      .single();

    if (insertError || !task) {
      setError(insertError?.message ?? "No se pudo crear la tarea.");
      setLoading(false);
      return;
    }

    // Avisa por WhatsApp a los asesores y al administrador. No bloquea
    // la publicación: si falla, la tarea igual queda creada.
    fetch(`/api/tasks/${task.id}/notify`, { method: "POST", keepalive: true }).catch(() => {});

    if (file) {
      const path = `${user.id}/${task.id}/${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("task-files")
        .upload(path, file);

      if (uploadError) {
        setError(`Tarea creada, pero falló la subida del archivo: ${uploadError.message}`);
        setLoading(false);
        return;
      }

      await supabase.from("tasks").update({ file_url: path }).eq("id", task.id);
    }

    setLoading(false);
    router.push(`/tasks/${task.id}`);
    router.refresh();
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pb-20 pt-8 sm:px-6 lg:pt-12">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-night/45">Nueva solicitud</p>
        <h2 className="mt-2 font-display text-[2.6rem] leading-none text-night sm:text-[3rem]">Cuéntanos qué necesitas</h2>
        <p className="mt-3 text-[15px] text-night/60">Publicar es gratis. Los asesores te enviarán propuestas y tú eliges.</p>
      </div>

      <form onSubmit={handleSubmit} className={`flex flex-col gap-4 ${card}`}>
        <div className="flex flex-col gap-1">
          <label htmlFor="subject" className="text-sm font-semibold text-night">
            Materia
          </label>
          <input
            id="subject"
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="description" className="text-sm font-semibold text-night">
            Descripción
          </label>
          <textarea
            id="description"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="budget" className="text-sm font-semibold text-night">
            Presupuesto
          </label>
          <input
            id="budget"
            type="number"
            min="0"
            step="0.01"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="dueDate" className="text-sm font-semibold text-night">
            Fecha límite
          </label>
          <input
            id="dueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="file" className="flex items-center gap-1.5 text-sm font-semibold text-night">
            <Paperclip className="size-4" />
            Archivo (opcional)
          </label>
          <input
            id="file"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm text-night/60 file:mr-3 file:rounded-lg file:border-0 file:bg-brand/10 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-dark hover:file:bg-brand/20"
          />
          <p className="text-xs text-night/40">Imagen, PDF o Word. Máximo 15 MB.</p>
        </div>

        {error && <p className="text-sm font-medium text-status-rejected">{error}</p>}

        <button type="submit" disabled={loading} className={btnPrimary}>
          <PlusCircle className="size-4" />
          {loading ? "Publicando..." : "Publicar tarea"}
        </button>
      </form>
    </main>
  );
}
