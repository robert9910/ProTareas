"use client";

import { useEffect, useRef, useState } from "react";
import { Send, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { card } from "@/lib/ui";

export type Message = {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export function MessageThread({
  taskId,
  currentUserId,
  names = {},
  initialMessages,
}: {
  taskId: string;
  currentUserId: string;
  /** Nombre corto de los otros participantes (public_profiles). */
  names?: Record<string, string>;
  /** Mensajes ya leídos en el servidor: el chat no aparece vacío al cargar. */
  initialMessages?: Message[];
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages ?? []);
  const [loaded, setLoaded] = useState(Boolean(initialMessages));
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();

    supabase
      .from("messages")
      .select("id, sender_id, content, created_at")
      .eq("task_id", taskId)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (data) setMessages(data);
        setLoaded(true);
      });

    const channel = supabase
      .channel(`messages:${taskId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `task_id=eq.${taskId}`,
        },
        (payload) => {
          const m = payload.new as Message;
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [taskId]);

  useEffect(() => {
    // Desplaza solo la lista (antes movía toda la página hasta el chat).
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setSending(true);

    const supabase = createClient();
    await supabase.from("messages").insert({
      task_id: taskId,
      sender_id: currentUserId,
      content: content.trim(),
    });

    setContent("");
    setSending(false);
  }

  return (
    <div id="mensajes" className={`flex scroll-mt-24 flex-col gap-3 ${card}`}>
      <h2 className="flex items-center gap-2 font-display text-[1.6rem] leading-none text-night">
        <MessageCircle className="size-5 text-brand-dark" />
        Mensajes
      </h2>

      <div
        ref={listRef}
        className="flex max-h-[26rem] flex-col gap-2 overflow-y-auto"
        aria-live="polite"
      >
        {!loaded && (
          <div className="flex animate-pulse flex-col gap-2 motion-reduce:animate-none" aria-label="Cargando mensajes">
            <div className="h-10 w-2/3 rounded-md bg-night/[0.06]" />
            <div className="ml-auto h-10 w-1/2 rounded-md bg-night/[0.08]" />
          </div>
        )}
        {loaded && !messages.length && (
          <p className="text-sm text-ink/50">
            Aún no hay mensajes. Escribe el primero.
          </p>
        )}
        {messages.map((m, i) => {
          const isMine = m.sender_id === currentUserId;
          const showName =
            !isMine &&
            names[m.sender_id] &&
            messages[i - 1]?.sender_id !== m.sender_id;
          return (
            <div
              key={m.id}
              className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
            >
              {showName && (
                <span className="mb-0.5 mt-1 px-1 text-[11.5px] font-semibold text-night/55">
                  {names[m.sender_id]}
                </span>
              )}
              <div
                className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                  isMine
                    ? "self-end rounded-br-sm bg-night text-paper"
                    : "self-start rounded-bl-sm bg-stone-soft/70 text-night"
                }`}
              >
                {m.content}
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Escribe un mensaje..."
          aria-label="Escribe un mensaje"
          className="flex-1 rounded-md border border-night/15 bg-white/70 px-3 py-2 text-sm text-night placeholder:text-night/40 focus:border-night/40 focus:outline-none focus:ring-2 focus:ring-brand/25"
        />
        <button
          type="submit"
          disabled={sending || !content.trim()}
          aria-label="Enviar mensaje"
          className="flex items-center justify-center rounded-md bg-night px-3 py-2 text-paper transition hover:bg-night-soft disabled:opacity-50"
        >
          <Send className="size-4" />
        </button>
      </form>
    </div>
  );
}
