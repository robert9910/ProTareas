"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Paperclip, PlusCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { btnPrimary, inputClass, card } from "@/lib/ui";
import { MIN_BUDGET, TASK_FILE_ACCEPT, TASK_FILE_MAX_MB, safeFileName, tomorrowISODate, uploadContentType } from "@/lib/tasks";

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

    if (file && file.size > TASK_FILE_MAX_MB * 1024 * 1024) {
      setError(`El archivo no puede pesar más de ${TASK_FILE_MAX_MB} MB. Si son varios, comprímelos en un ZIP.`);
      return;
    }
    if (budget && Number(budget) < MIN_BUDGET) {
      setError(`El presupuesto mínimo es de $${MIN_BUDGET}. Si no sabes cuánto ofrecer, déjalo vacío y los asesores te propondrán un precio.`);
      return;
    }
    if (dueDate && dueDate < tomorrowISODate()) {
      setError("La fecha límite debe ser a partir de mañana.");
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
      setError(
        insertError?.code === "42501"
          ? `No se pudo publicar. Revisa que el presupuesto sea de al menos $${MIN_BUDGET} y que la fecha límite sea a partir de mañana. Solo las cuentas de estudiante pueden publicar.`
          : "No pudimos publicar tu solicitud. Inténtalo de nuevo."
      );
      setLoading(false);
      return;
    }

    // Avisa por WhatsApp a los asesores y al administrador. No bloquea
    // la publicación: si falla, la tarea igual queda creada.
    fetch(`/api/tasks/${task.id}/notify`, { method: "POST", keepalive: true }).catch(() => {});

    if (file) {
      const path = `${user.id}/${task.id}/${safeFileName(file.name)}`;
      const { error: uploadError } = await supabase.storage
        .from("task-files")
        .upload(path, file, { contentType: uploadContentType(file) });

      if (uploadError) {
        setError("Tu solicitud se publicó, pero no se pudo subir el archivo. Compártelo por el chat con tu asesor.");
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
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pb-20 pt-8 sm:px-6 lg:pt-12">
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
            min={MIN_BUDGET}
            step="1"
            inputMode="numeric"
            placeholder="Opcional"
            aria-describedby="budget-hint"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className={inputClass}
          />
          <p id="budget-hint" className="text-xs text-night/45">
            Mínimo ${MIN_BUDGET}. Si no sabes cuánto ofrecer, déjalo vacío y los asesores te propondrán un precio.
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="dueDate" className="text-sm font-semibold text-night">
            Fecha límite
          </label>
          <input
            id="dueDate"
            type="date"
            min={tomorrowISODate()}
            suppressHydrationWarning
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
            accept={TASK_FILE_ACCEPT}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm text-night/60 file:mr-3 file:rounded-lg file:border-0 file:bg-brand/10 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-dark hover:file:bg-brand/20"
          />
          <p className="text-xs text-night/45">
            PDF, Word, Excel, PowerPoint, imágenes, ZIP, SPSS, R, Python, AutoCAD o SolidWorks. Máximo {TASK_FILE_MAX_MB} MB; si son varios, comprímelos en un ZIP.
          </p>
        </div>

        {error && <p role="alert" className="text-sm font-medium text-status-rejected">{error}</p>}

        <button type="submit" disabled={loading} className={btnPrimary}>
          <PlusCircle className="size-4" />
          {loading ? "Publicando..." : "Publicar solicitud"}
        </button>
      </form>
    </div>
  );
}
