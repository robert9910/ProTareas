// Reglas de negocio de las solicitudes, compartidas por cliente y servidor.
// Las mismas reglas viven en la base (migración 0011) para que no dependan
// de la interfaz.

/** Presupuesto mínimo (MXN) cuando el estudiante lo indica. */
export const MIN_BUDGET = 50;

// due_date se guarda como medianoche UTC del día elegido. Se considera
// vencida al terminar ese día en hora del centro de México (UTC-6):
// medianoche UTC + 30 h. La migración 0011 usa el mismo margen.
const GRACE_MS = 30 * 60 * 60 * 1000;

/** Fecha ISO: las solicitudes con due_date anterior a esto ya vencieron. */
export function expiryCutoffISO(now = Date.now()) {
  return new Date(now - GRACE_MS).toISOString();
}

/** Filtro PostgREST para `.or(...)`: sin fecha límite o todavía vigente. */
export function notExpiredFilter(now = Date.now()) {
  return `due_date.is.null,due_date.gt.${expiryCutoffISO(now)}`;
}

export function isExpired(task: { status: string; due_date: string | null }, now = Date.now()) {
  return task.status === "open" && Boolean(task.due_date) && new Date(task.due_date!).getTime() + GRACE_MS <= now;
}

/** "YYYY-MM-DD" de mañana en la zona horaria del navegador/servidor. */
export function tomorrowISODate(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Archivos de la solicitud (bucket task-files, migración 0011).
export const TASK_FILE_MAX_MB = 50;
export const TASK_FILE_ACCEPT = [
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".csv", ".ppt", ".pptx", ".txt",
  ".zip", ".rar", ".7z", ".png", ".jpg", ".jpeg", ".webp", ".gif",
  ".sav", ".spv", ".R", ".rmd", ".py", ".ipynb", ".m", ".dwg", ".dxf", ".sldprt", ".sldasm", ".slddrw",
].join(",");

/** Nombre seguro para Storage: sin acentos, espacios ni caracteres raros. */
export function safeFileName(name: string) {
  const clean = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w.\-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(-120);
  return clean || "archivo";
}

// Tipos que aceptan los buckets (0011). Lo demás (.sav, .dwg, .rar, .py…)
// se sube como application/octet-stream para que Storage no lo rechace.
const BUCKET_MIME = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
  "text/csv",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

export function uploadContentType(file: { type: string }) {
  return BUCKET_MIME.has(file.type) ? file.type : "application/octet-stream";
}
