"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Paperclip, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { submitDeliverable } from "@/app/(app)/tasks/[id]/deliverables";
import { btnPrimary, inputClass } from "@/lib/ui";

const MAX_FILES = 5;
const MAX_SIZE = 50 * 1024 * 1024;

// Nombre seguro para Storage: sin acentos ni caracteres raros.
function safeName(name: string) {
  const clean = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w.\-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(-120);
  return clean || "archivo";
}

function size(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

export function DeliverableUpload({ taskId, nextVersion }: { taskId: string; nextVersion: number }) {
  const router = useRouter();
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function add(list: FileList | null) {
    if (!list) return;
    setError(null);
    const next = [...files];
    for (const f of Array.from(list)) {
      if (f.size > MAX_SIZE) {
        setError(`"${f.name}" pesa más de 50 MB.`);
        continue;
      }
      if (!next.some((x) => x.name === f.name && x.size === f.size)) next.push(f);
    }
    if (next.length > MAX_FILES) setError(`Puedes adjuntar hasta ${MAX_FILES} archivos.`);
    setFiles(next.slice(0, MAX_FILES));
    if (input.current) input.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current || !files.length) return;
    busy.current = true;
    setError(null);

    const supabase = createClient();
    const folder = `${taskId}/${crypto.randomUUID()}`;
    const uploaded: { path: string; name: string; size: number }[] = [];
    for (const [i, f] of files.entries()) {
      setProgress(`Subiendo ${i + 1} de ${files.length}…`);
      const path = `${folder}/${safeName(f.name)}`;
      const { error: upErr } = await supabase.storage
        .from("deliverables")
        .upload(path, f, { contentType: f.type || "application/octet-stream" });
      if (upErr) {
        busy.current = false;
        setProgress(null);
        setError(
          /mime|type/i.test(upErr.message)
            ? `El tipo de "${f.name}" no está permitido. Usa PDF, Word, Excel, PowerPoint, ZIP, imagen o texto.`
            : `No se pudo subir "${f.name}". Inténtalo de nuevo.`
        );
        return;
      }
      uploaded.push({ path, name: f.name, size: f.size });
    }

    setProgress("Registrando la entrega…");
    const res = await submitDeliverable(taskId, note, uploaded);
    busy.current = false;
    setProgress(null);
    if (!res.ok) return setError(res.error);
    setFiles([]);
    setNote("");
    router.refresh();
  }

  const working = progress !== null;

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <p className="text-[14px] font-semibold text-night">
        {nextVersion > 1 ? `Subir versión ${nextVersion}` : "Subir entrega"}
      </p>
      <label
        className="flex cursor-pointer flex-col items-center gap-1.5 rounded-md border border-dashed border-night/25 bg-white/50 px-4 py-6 text-center text-[13.5px] text-night/60 transition hover:border-night/50 hover:bg-white focus-within:outline-2 focus-within:outline-brand-dark"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          add(e.dataTransfer.files);
        }}
      >
        <FileUp className="size-5 text-night/45" />
        <span>
          <strong className="text-night">Elige archivos</strong> o arrástralos aquí
        </span>
        <span className="text-[12px] text-night/45">Hasta 5 archivos de 50 MB: PDF, Word, Excel, PowerPoint, ZIP, imágenes o texto</span>
        <input ref={input} type="file" multiple className="sr-only" onChange={(e) => add(e.target.files)} disabled={working} />
      </label>

      {files.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {files.map((f) => (
            <li key={f.name + f.size} className="flex items-center justify-between gap-2 rounded-md bg-stone-soft/50 px-3 py-2 text-[13px]">
              <span className="flex min-w-0 items-center gap-2 text-night">
                <Paperclip className="size-3.5 shrink-0 text-night/45" />
                <span className="truncate">{f.name}</span>
                <span className="shrink-0 text-night/45">{size(f.size)}</span>
              </span>
              <button
                type="button"
                onClick={() => setFiles(files.filter((x) => x !== f))}
                disabled={working}
                aria-label={`Quitar ${f.name}`}
                className="rounded p-1 text-night/45 hover:bg-white hover:text-night"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={2000}
        rows={3}
        placeholder="Mensaje para el estudiante (opcional): qué incluye, cómo revisarlo…"
        aria-label="Mensaje para el estudiante"
        className={inputClass}
        disabled={working}
      />

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!files.length || working} className={btnPrimary}>
          <FileUp className="size-4" />
          {progress ?? "Enviar entrega"}
        </button>
        <span className="text-[12.5px] text-night/50">El estudiante podrá aprobarla o pedirte cambios.</span>
      </div>
      {error && (
        <p role="alert" className="text-[13.5px] font-medium text-[#b91c1c]">
          {error}
        </p>
      )}
    </form>
  );
}
