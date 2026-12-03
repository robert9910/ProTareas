// Formateo para es-MX. Se usa solo en el servidor (o se pasa ya
// formateado a componentes cliente) para no provocar diferencias de
// hidratación por zona horaria.

const TZ = "America/Tijuana";

const money = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

export function formatMoney(value: number | string | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? money.format(n) : null;
}

const shortDate = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: TZ });
// due_date se guarda como fecha sin hora (medianoche UTC): se muestra en UTC
// para que no se recorra un día.
const dueDateFmt = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });

export function formatDate(iso: string | null | undefined): string | null {
  return iso ? shortDate.format(new Date(iso)) : null;
}

export function formatDueDate(iso: string | null | undefined): string | null {
  return iso ? dueDateFmt.format(new Date(iso)) : null;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const min = Math.round(diff / 60000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  if (d < 7) return d === 1 ? "ayer" : `hace ${d} días`;
  return formatDate(iso) ?? "";
}

/** Días completos entre hoy (UTC) y la fecha límite. Negativo = vencida. */
export function daysUntil(dueIso: string | null, now = Date.now()): number | null {
  if (!dueIso) return null;
  const due = new Date(dueIso);
  const today = new Date(now);
  const a = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const b = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  return Math.round((b - a) / 86400000);
}

export function dueLabel(dueIso: string | null, now = Date.now()): string | null {
  const d = daysUntil(dueIso, now);
  if (d === null) return null;
  if (d < 0) return d === -1 ? "Venció ayer" : `Venció hace ${-d} días`;
  if (d === 0) return "Vence hoy";
  if (d === 1) return "Vence mañana";
  return `Vence en ${d} días`;
}

export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}
