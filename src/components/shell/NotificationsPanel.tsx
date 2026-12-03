"use client";

import { useStoredValue } from "./useStoredValue";
import Link from "next/link";
import { AlertCircle, CreditCard, FileText, Inbox, MessageSquare, Star } from "lucide-react";
import type { ShellData, ShellNotification } from "@/lib/dashboard/notifications";

const SEEN_KEY = "pt:notifications-seen";

// "Leído" = anterior a la última vez que abriste el panel en este
// dispositivo. No existe estado de lectura en la base de datos.
export function useUnread(items: ShellNotification[]) {
  const [seenAt, setSeenAt, ready] = useStoredValue(SEEN_KEY);

  const isUnread = (n: ShellNotification) => ready && (!seenAt || n.at > seenAt);
  const unread = ready ? items.filter(isUnread).length : 0;

  function markAllRead() {
    const latest = items[0]?.at;
    if (latest && (!seenAt || latest > seenAt)) setSeenAt(latest);
  }

  return { unread, isUnread, markAllRead };
}

const ICONS = {
  proposal: Inbox,
  payment: CreditCard,
  message: MessageSquare,
  review: Star,
  task: FileText,
  delivery: FileText,
};

const TONE_DOT: Record<string, string> = {
  open: "bg-brand",
  pending: "bg-status-pending",
  progress: "bg-brand-dark",
  done: "bg-status-completed",
  alert: "bg-status-rejected",
  muted: "bg-night/30",
};

export function NotificationsPanel({ data, onNavigate }: { data: ShellData; onNavigate: () => void }) {
  const { isUnread } = useUnread(data.notifications);

  return (
    <div className="flex max-h-[70svh] flex-col">
      <div className="flex items-baseline justify-between border-b border-stone-soft px-4 py-3">
        <p className="font-display text-xl text-night">Notificaciones</p>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-night/40">Al cerrar se marcan como leídas</p>
      </div>

      <div className="overflow-y-auto">
        {data.attention.length > 0 && (
          <section className="border-b border-stone-soft bg-status-pending/[0.06] px-2 py-2">
            <p className="px-2 pb-1 pt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-status-pending">
              Requiere tu atención
            </p>
            {data.attention.map((a) => (
              <Link
                key={a.id}
                href={a.href}
                onClick={onNavigate}
                className="flex gap-3 rounded px-2 py-2 hover:bg-white"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-status-pending" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-night">{a.title}</span>
                  <span className="block truncate text-[13px] text-night/60">{a.detail}</span>
                </span>
              </Link>
            ))}
          </section>
        )}

        {data.notifications.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-night/50">
            Aún no hay actividad. Aquí verás propuestas, pagos y mensajes.
          </p>
        ) : (
          <ul className="p-2">
            {data.notifications.map((n) => {
              const Icon = ICONS[n.kind];
              const unread = isUnread(n);
              return (
                <li key={n.id}>
                  <Link
                    href={n.href}
                    onClick={onNavigate}
                    className={`flex gap-3 rounded px-2 py-2.5 transition hover:bg-stone-soft/50 ${unread ? "" : "opacity-65"}`}
                  >
                    <span className="relative mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-stone-soft/70 text-night/70">
                      <Icon className="size-4" />
                      {unread && <span className={`absolute -right-0.5 -top-0.5 size-2.5 rounded-full ring-2 ring-white ${TONE_DOT[n.tone]}`} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm text-night ${unread ? "font-semibold" : ""}`}>{n.title}</span>
                      {n.detail && <span className="block truncate text-[13px] text-night/55">{n.detail}</span>}
                    </span>
                    <span className="shrink-0 pt-0.5 font-mono text-[10px] text-night/40">{n.ago}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
