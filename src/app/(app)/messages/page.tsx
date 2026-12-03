import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getViewer } from "@/lib/viewer";
import { createClient } from "@/lib/supabase/server";
import { getStudentData } from "@/lib/dashboard/student";
import { getAdvisorData } from "@/lib/dashboard/advisor";
import { timeAgo } from "@/lib/dashboard/format";
import type { MessageRow } from "@/lib/dashboard/types";
import { getDisplayNames } from "@/lib/dashboard/names";
import { EmptyState, Eyebrow, Page } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Mensajes" };

// Bandeja de conversaciones: el chat vive en cada proyecto
// (MessageThread con Realtime); aquí solo se listan, con el último
// mensaje. RLS (is_task_participant) limita lo que se puede leer.
export default async function MessagesPage() {
  const viewer = await getViewer();
  if (viewer.isAdmin || !viewer.role) redirect("/dashboard");

  let tasks: { id: string; subject: string; status: string }[] = [];
  if (viewer.role === "student") {
    tasks = (await getStudentData(viewer.id)).projects.map((p) => ({ id: p.id, subject: p.subject, status: p.status }));
  } else {
    tasks = (await getAdvisorData(viewer.id)).myProposals
      .filter((p) => p.task)
      .map((p) => ({ id: p.task!.id, subject: p.task!.subject, status: p.task!.status }));
  }

  const ids = tasks.map((t) => t.id);
  const supabase = await createClient();
  const { data } = ids.length
    ? await supabase
        .from("messages")
        .select("id, task_id, sender_id, content, created_at")
        .in("task_id", ids)
        .order("created_at", { ascending: false })
        .limit(300)
    : { data: [] };

  const names = await getDisplayNames(supabase, (data ?? []).map((m) => m.sender_id).filter((id) => id !== viewer.id));
  // Con quién es la conversación: el último remitente que no eres tú.
  const other = new Map<string, string>();
  for (const m of (data ?? []) as MessageRow[]) {
    if (m.sender_id !== viewer.id && !other.has(m.task_id) && names.get(m.sender_id)) other.set(m.task_id, names.get(m.sender_id)!);
  }
  const last = new Map<string, { msg: MessageRow; total: number }>();
  for (const m of (data ?? []) as MessageRow[]) {
    const cur = last.get(m.task_id);
    if (cur) cur.total++;
    else last.set(m.task_id, { msg: m, total: 1 });
  }
  const threads = tasks
    .filter((t) => last.has(t.id))
    .map((t) => ({ ...t, ...last.get(t.id)! }))
    .sort((a, b) => b.msg.created_at.localeCompare(a.msg.created_at));

  return (
    <Page>
      <div className="mb-8 max-w-2xl">
        <Eyebrow>Conversaciones</Eyebrow>
        <h2 className="mt-2 font-display text-[2.6rem] leading-none text-night sm:text-[3.2rem]">Mensajes</h2>
        <p className="mt-3 text-[15px] text-night/60">
          Cada conversación pertenece a un proyecto. Ábrela para responder en tiempo real.
        </p>
      </div>

      {threads.length === 0 ? (
        <EmptyState
          mark="“"
          title="Aún no tienes conversaciones."
          text={
            viewer.role === "student"
              ? "Cuando un asesor te escriba sobre una de tus solicitudes, la conversación aparecerá aquí."
              : "Cuando envíes una propuesta podrás conversar con el estudiante desde la solicitud."
          }
          action={viewer.role === "student" ? { href: "/tasks", label: "Ver mis proyectos" } : { href: "/tasks", label: "Explorar solicitudes" }}
        />
      ) : (
        <ul className="max-w-3xl divide-y divide-night/10 border-y border-night/10">
          {threads.map((t) => {
            const mine = t.msg.sender_id === viewer.id;
            return (
              <li key={t.id}>
                <Link href={`/tasks/${t.id}#mensajes`} className="group flex items-center gap-4 py-4 sm:px-2 sm:hover:bg-white/60">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-night font-display text-xl text-paper">
                    {t.subject.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-[15px] font-semibold text-night">{t.subject}</span>
                      <time dateTime={t.msg.created_at} className="shrink-0 font-mono text-[10.5px] text-night/45">
                        {timeAgo(t.msg.created_at)}
                      </time>
                    </span>
                    <span className="mt-0.5 block truncate text-[13.5px] text-night/60">
                      {mine ? <span className="text-night/45">Tú: </span> : null}
                      {t.msg.content}
                    </span>
                    <span className="mt-1 block font-mono text-[10.5px] uppercase tracking-[0.1em] text-night/40">
                      {other.get(t.id) && <span className="normal-case tracking-normal text-night/60">{other.get(t.id)} · </span>}
                      {t.total} {t.total === 1 ? "mensaje" : "mensajes"}
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-night/30 transition group-hover:translate-x-0.5 group-hover:text-night" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
