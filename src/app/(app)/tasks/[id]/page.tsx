import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, Download, Paperclip, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { stageFor, STUDENT_STEPS } from "@/lib/dashboard/student";
import { dueLabel, formatDate, formatDueDate, formatMoney, timeAgo } from "@/lib/dashboard/format";
import type { DeliverableRow, PaymentRow, ProposalRow, TaskRow, Tone } from "@/lib/dashboard/types";
import { getDisplayNames } from "@/lib/dashboard/names";
import { ProposalForm } from "@/components/ProposalForm";
import { ProposalActions } from "@/components/ProposalActions";
import { DeliverableUpload } from "@/components/deliverables/DeliverableUpload";
import { DeliverableReview } from "@/components/deliverables/DeliverableReview";
import { MessageThread } from "@/components/MessageThread";
import { ReviewForm } from "@/components/ReviewForm";
import { ReviewDisplay } from "@/components/ReviewDisplay";
import { Badge, Eyebrow, Page } from "@/components/dashboard/ui";
import { card } from "@/lib/ui";
import { mercadoPagoEnabled } from "@/lib/mercadopago";
import { isExpired } from "@/lib/tasks";
import { CancelTaskButton } from "@/components/CancelTaskButton";
import { MyProposalActions } from "@/components/MyProposal";
import { advisorNet } from "@/lib/fees";

const TASK_TONE: Record<string, { label: string; tone: Tone }> = {
  open: { label: "Abierta", tone: "open" },
  assigned: { label: "Asignada", tone: "progress" },
  completed: { label: "Completada", tone: "done" },
  cancelled: { label: "Cancelada", tone: "muted" },
};
const DELIVERABLE_TONE: Record<string, { label: string; tone: Tone }> = {
  submitted: { label: "En revisión", tone: "pending" },
  changes_requested: { label: "Cambios solicitados", tone: "alert" },
  approved: { label: "Aprobada", tone: "done" },
};
const PROPOSAL_TONE: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Pendiente", tone: "pending" },
  accepted: { label: "Aceptada", tone: "done" },
  rejected: { label: "Rechazada", tone: "muted" },
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("tasks").select("subject").eq("id", id).maybeSingle();
  return { title: data?.subject ?? "Solicitud" };
}

export default async function TaskDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pago?: string }>;
}) {
  const { id } = await params;
  const { pago } = await searchParams;
  const viewer = await getViewer();
  const supabase = await createClient();

  const { data: taskData } = await supabase
    .from("tasks")
    .select("id, subject, description, budget, due_date, status, student_id, file_url, created_at")
    .eq("id", id)
    .single();

  if (!taskData) notFound();
  const task = taskData as TaskRow;

  const isOwner = viewer.id === task.student_id;
  const isAdvisor = viewer.role === "advisor";

  // RLS: el dueño ve todas las propuestas; un asesor solo la suya.
  const [{ data: proposalData }, { data: paymentData }, { data: review }, { data: deliverableData }] = await Promise.all([
    supabase
      .from("proposals")
      .select("id, task_id, advisor_id, price, message, status, created_at")
      .eq("task_id", id)
      .order("created_at", { ascending: true }),
    isOwner
      ? supabase.from("payments").select("id, task_id, proposal_id, status, amount, provider, created_at").eq("task_id", id)
      : Promise.resolve({ data: [] }),
    supabase.from("reviews").select("rating, comment").eq("task_id", id).maybeSingle(),
    // RLS: solo el estudiante dueño y el asesor que entrega ven las entregas.
    supabase
      .from("deliverables")
      .select("id, task_id, advisor_id, version, note, files, status, feedback, created_at, reviewed_at")
      .eq("task_id", id)
      .order("version", { ascending: false }),
  ]);
  const deliverables = (deliverableData ?? []) as DeliverableRow[];
  const latestDeliverable = deliverables[0] ?? null;
  const proposals = (proposalData ?? []) as ProposalRow[];
  const payments = (paymentData ?? []) as PaymentRow[];

  const advisorIds = proposals.map((p) => p.advisor_id);
  const { data: advisorProfiles } = advisorIds.length
    ? await supabase.from("advisor_profiles").select("user_id, subjects, bio, rating_avg").in("user_id", advisorIds)
    : { data: [] };
  const profileByAdvisor = new Map(advisorProfiles?.map((p) => [p.user_id, p]));
  // Nombres cortos: public_profiles solo devuelve a quienes comparten la solicitud.
  const names = await getDisplayNames(supabase, [task.student_id, ...advisorIds]);
  const paymentByProposal = new Map(payments.map((p) => [p.proposal_id, p]));
  // Comprobante en revisión o pago de Mercado Pago sin acreditar: bloquea elegir otra.
  const paymentInReview = payments.find((p) => p.status === "pending_review" || p.status === "processing");

  let fileUrl: string | null = null;
  if (task.file_url) {
    const { data: signed } = await supabase.storage.from("task-files").createSignedUrl(task.file_url, 60 * 60);
    fileUrl = signed?.signedUrl ?? null;
  }

  const myProposal = proposals.find((p) => p.advisor_id === viewer.id);
  // Mensajes leídos en el servidor (RLS: solo participantes).
  const { data: initialMessages } =
    isOwner || myProposal
      ? await supabase.from("messages").select("id, sender_id, content, created_at").eq("task_id", id).order("created_at", { ascending: true })
      : { data: null };

  // Para el asesor: estado de pago de su propuesta, si su perfil le permite
  // proponer y señales del estudiante (UX-12). tasks y reviews son legibles
  // para cualquier usuario autenticado; no se expone nada privado.
  const advisorView = isAdvisor && !isOwner;
  const [myPaymentsRes, myProfileRes, studentTasksRes, studentReviewsRes] = advisorView
    ? await Promise.all([
        myProposal
          ? supabase.from("payments").select("status").eq("proposal_id", myProposal.id)
          : Promise.resolve({ data: [] as { status: string }[] }),
        supabase.from("advisor_profiles").select("subjects, bio").eq("user_id", viewer.id).maybeSingle(),
        supabase.from("tasks").select("status").eq("student_id", task.student_id),
        supabase.from("reviews").select("rating").eq("student_id", task.student_id),
      ])
    : [{ data: [] }, { data: null }, { data: [] }, { data: [] }];
  const myPayments = (myPaymentsRes.data ?? []) as { status: string }[];
  const myProfile = myProfileRes.data as { subjects: string[] | null; bio: string | null } | null;
  const profileReady = Boolean(myProfile && (myProfile.subjects?.length ?? 0) > 0 && (myProfile.bio ?? "").trim().length >= 30);
  const studentTasks = (studentTasksRes.data ?? []) as { status: string }[];
  const studentRatings = (studentReviewsRes.data ?? []) as { rating: number }[];
  const proposalLock = !myProposal
    ? null
    : myProposal.status !== "pending"
      ? "La propuesta ya no está pendiente, así que no se puede editar."
      : myPayments.some((p) => ["pending_review", "processing", "approved"].includes(p.status))
        ? "El estudiante está pagando esta propuesta; ya no se puede editar ni retirar."
        : null;
  const canWithdraw = myProposal?.status === "pending" && myPayments.length === 0;
  const isParticipant = isOwner || Boolean(myProposal);
  const isAcceptedAdvisor = myProposal?.status === "accepted";
  const acceptedProposal = proposals.find((p) => p.status === "accepted");
  const stage = isOwner ? stageFor(task, proposals, payments, Boolean(review), latestDeliverable) : null;

  // Enlaces de descarga firmados (1 h). La policy del bucket vuelve a validar quién lee.
  const fileLinks = new Map<string, string>();
  for (const d of deliverables) {
    for (const f of d.files ?? []) {
      const { data: signed } = await supabase.storage.from("deliverables").createSignedUrl(f.path, 60 * 60, { download: f.name });
      if (signed?.signedUrl) fileLinks.set(f.path, signed.signedUrl);
    }
  }
  const showDeliverables =
    (isOwner || isAcceptedAdvisor) && (task.status === "assigned" || (task.status === "completed" && deliverables.length > 0));
  const canUpload = isAcceptedAdvisor && task.status === "assigned" && latestDeliverable?.status !== "submitted";
  const canReview = isOwner && task.status === "assigned" && latestDeliverable?.status === "submitted";
  const counterpartName = isOwner
    ? acceptedProposal && names.get(acceptedProposal.advisor_id)
    : names.get(task.student_id);
  const status = TASK_TONE[task.status] ?? { label: task.status, tone: "muted" as Tone };
  const due = dueLabel(task.due_date);
  const expired = isExpired(task);

  const back = isOwner
    ? { href: "/tasks", label: "Mis proyectos" }
    : isAcceptedAdvisor
      ? { href: "/tasks/accepted", label: "Mis proyectos" }
      : { href: "/tasks", label: "Oportunidades" };

  return (
    <Page>
      <Link href={back.href} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-night/55 transition hover:text-night">
        <ArrowLeft className="size-4" />
        {back.label}
      </Link>

      <header className="mt-6 grid gap-6 border-b border-night/10 pb-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
        <div className="min-w-0 motion-safe:animate-[rise_0.5s_both]">
          <Eyebrow>Solicitud · publicada {formatDate(task.created_at)}</Eyebrow>
          <h2 className="mt-3 font-display text-[2.4rem] leading-[1] tracking-[-0.01em] text-night sm:text-[3rem]">{task.subject}</h2>
          <p className="mt-4 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-night/70">{task.description}</p>
          {fileUrl && (
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-md border border-night/15 bg-white/70 px-3 py-2 text-[13.5px] font-semibold text-night hover:border-night/40"
            >
              <Paperclip className="size-4" />
              Ver archivo adjunto
            </a>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 self-start rounded-md bg-night p-5 text-paper lg:grid-cols-1">
          <div className="col-span-2 lg:col-span-1">
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-paper/45">Estado</dt>
            <dd className="mt-2">
              <span className="rounded-full bg-paper px-2.5 py-1 text-[12px] font-semibold text-night">{stage?.label ?? status.label}</span>
            </dd>
            {stage && stage.key !== "cancelled" && (
              <div className="mt-4">
                <div className="flex items-center gap-1">
                  {STUDENT_STEPS.map((s, i) => (
                    <span key={s} title={s} className={`h-1 flex-1 rounded-full ${i <= stage.step ? "bg-brand" : "bg-paper/20"}`} />
                  ))}
                </div>
                <p className="mt-2 text-[13px] text-paper/70">{stage.next}</p>
              </div>
            )}
          </div>
          <div>
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-paper/45">Presupuesto</dt>
            <dd className="mt-1 font-display text-[1.8rem] leading-none">{formatMoney(task.budget) ?? "—"}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-paper/45">Fecha límite</dt>
            <dd className="mt-1 font-display text-[1.8rem] leading-none">{formatDueDate(task.due_date) ?? "—"}</dd>
            {due && (task.status === "open" || task.status === "assigned") && (
              <p className="mt-1 flex items-center gap-1 text-[12px] text-paper/60">
                <CalendarClock className="size-3" />
                {due}
              </p>
            )}
          </div>
        </dl>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <div className="flex min-w-0 flex-col gap-8">
          {showDeliverables && (
            <section id="entregas" className="scroll-mt-24">
              <div className="flex items-end justify-between gap-3 border-b border-night/10 pb-3">
                <h3 className="font-display text-[2rem] leading-none text-night">
                  Entregas <span className="font-mono text-[13px] text-night/45">{deliverables.length}</span>
                </h3>
                {counterpartName && (
                  <span className="text-[13px] text-night/55">
                    {isOwner ? "Asesor" : "Estudiante"}: <strong className="text-night">{counterpartName}</strong>
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-col gap-3">
                {!deliverables.length && (
                  <p className="rounded-md border border-dashed border-night/20 px-5 py-6 text-center text-[14px] text-night/55">
                    {isOwner
                      ? "Tu asesor aún no sube una entrega. Cuando lo haga, podrás descargarla y aprobarla o pedir cambios aquí."
                      : "Aún no has subido ninguna entrega. Sube los archivos cuando el trabajo esté listo."}
                  </p>
                )}

                {canReview && latestDeliverable && (
                  <DeliverableReview deliverableId={latestDeliverable.id} version={latestDeliverable.version} />
                )}

                {canUpload && (
                  <div className={card}>
                    {latestDeliverable?.status === "changes_requested" && (
                      <p className="mb-3 border-l-2 border-status-rejected bg-status-rejected/[0.06] px-3 py-2 text-[13.5px] text-night">
                        El estudiante pidió cambios en la versión {latestDeliverable.version}. Revisa su comentario abajo y sube una nueva versión.
                      </p>
                    )}
                    <DeliverableUpload taskId={task.id} nextVersion={(latestDeliverable?.version ?? 0) + 1} />
                  </div>
                )}

                {deliverables.map((d) => {
                  const dt = DELIVERABLE_TONE[d.status] ?? { label: d.status, tone: "muted" as Tone };
                  return (
                    <article key={d.id} className={`${card} flex flex-col gap-3`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-[1.5rem] leading-none text-night">Versión {d.version}</p>
                          <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-night/45">Enviada {timeAgo(d.created_at)}</p>
                        </div>
                        <Badge tone={dt.tone}>{dt.label}</Badge>
                      </div>
                      {d.note && <p className="whitespace-pre-line text-[14px] leading-relaxed text-night/75">{d.note}</p>}
                      <ul className="flex flex-col gap-1.5">
                        {(d.files ?? []).map((f) => {
                          const href = fileLinks.get(f.path);
                          return (
                            <li key={f.path}>
                              {href ? (
                                <a
                                  href={href}
                                  className="inline-flex max-w-full items-center gap-2 rounded-md border border-night/15 bg-white/70 px-3 py-2 text-[13.5px] font-semibold text-night hover:border-night/40"
                                >
                                  <Download className="size-4 shrink-0" />
                                  <span className="truncate">{f.name}</span>
                                </a>
                              ) : (
                                <span className="text-[13.5px] text-night/50">{f.name} (no disponible)</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      {d.feedback && (
                        <div className="border-l-2 border-night/20 pl-3 text-[13.5px] text-night/70">
                          <p className="font-semibold text-night">
                            {d.status === "approved" ? "Comentario del estudiante" : "Cambios solicitados"}
                            {d.reviewed_at && <span className="font-normal text-night/45"> · {timeAgo(d.reviewed_at)}</span>}
                          </p>
                          <p className="mt-1 whitespace-pre-line">{d.feedback}</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {task.status === "completed" &&
            (review ? (
              <ReviewDisplay rating={review.rating} comment={review.comment} />
            ) : (
              isOwner &&
              acceptedProposal && <ReviewForm taskId={task.id} studentId={viewer.id} advisorId={acceptedProposal.advisor_id} />
            ))}

          {advisorView && (
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-night/60">
              <span>
                <strong className="text-night">Sobre el estudiante:</strong>{" "}
                {studentTasks.length} {studentTasks.length === 1 ? "solicitud publicada" : "solicitudes publicadas"} ·{" "}
                {studentTasks.filter((t) => t.status === "completed").length} cerradas
                {studentTasks.filter((t) => t.status === "cancelled").length > 0 &&
                  ` · ${studentTasks.filter((t) => t.status === "cancelled").length} canceladas`}
              </span>
              {studentRatings.length > 0 && (
                <span>
                  Califica a sus asesores con{" "}
                  {(studentRatings.reduce((a, r) => a + r.rating, 0) / studentRatings.length).toFixed(1)} en promedio
                </span>
              )}
            </p>
          )}

          {isAdvisor && !isOwner && (
            <>
              {myProposal ? (
                <section className={`${card} flex flex-col gap-4`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-night/45">Tu propuesta · {timeAgo(myProposal.created_at)}</p>
                      <p className="mt-1 font-display text-[2rem] leading-none text-night">{formatMoney(myProposal.price)}</p>
                      <p className="mt-1 text-[12.5px] text-night/55">Recibes {formatMoney(advisorNet(Number(myProposal.price)))} después de la comisión.</p>
                      {myProposal.message && <p className="mt-2 max-w-xl text-[14px] text-night/65">“{myProposal.message}”</p>}
                    </div>
                    <Badge tone={PROPOSAL_TONE[myProposal.status]?.tone ?? "muted"}>{PROPOSAL_TONE[myProposal.status]?.label ?? myProposal.status}</Badge>
                  </div>
                  {myProposal.status === "pending" && (
                    <MyProposalActions
                      proposalId={myProposal.id}
                      price={Number(myProposal.price)}
                      message={myProposal.message}
                      locked={proposalLock ?? (canWithdraw ? null : "El estudiante ya intentó pagar esta propuesta; si necesitas cambiarla, escríbele por el chat.")}
                    />
                  )}
                </section>
              ) : task.status === "open" && !expired && !profileReady ? (
                <section className="border-l-2 border-status-pending bg-status-pending/[0.08] px-4 py-3 text-[14px] text-night">
                  <p className="font-semibold">Completa tu perfil para enviar propuestas</p>
                  <p className="mt-1 text-night/70">
                    Necesitas al menos una materia y una descripción de 30 caracteres. Es lo que ven los estudiantes al comparar propuestas.
                  </p>
                  <Link href="/profile" className="mt-2 inline-block font-semibold text-brand-dark hover:underline">
                    Completar mi perfil
                  </Link>
                </section>
              ) : task.status === "open" && !expired ? (
                <ProposalForm taskId={task.id} budgetLabel={formatMoney(task.budget)} />
              ) : (
                <p className="border-l-2 border-night/20 bg-white/60 px-4 py-3 text-[14px] text-night/65">
                  {expired
                    ? "La fecha límite de esta solicitud ya pasó, así que ya no admite propuestas."
                    : `Esta solicitud ya no admite propuestas (${status.label.toLowerCase()}).`}
                </p>
              )}
            </>
          )}

          {isOwner && (
            <section id="propuestas" className="scroll-mt-24">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-night/10 pb-3">
                <h3 className="font-display text-[2rem] leading-none text-night">
                  Propuestas <span className="font-mono text-[13px] text-night/45">{proposals.length}</span>
                </h3>
                {task.status === "open" && !paymentInReview && <CancelTaskButton taskId={task.id} />}
              </div>
              {expired && (
                <p className="mt-4 border-l-2 border-status-rejected bg-status-rejected/[0.06] px-4 py-3 text-[14px] text-night">
                  La fecha límite ya pasó y los asesores ya no pueden enviar propuestas.
                  {proposals.some((p) => p.status === "pending")
                    ? " Si aún te interesa una propuesta, acuerda una nueva fecha por el chat antes de pagar."
                    : " Puedes cancelarla y publicar una nueva con otra fecha."}
                </p>
              )}
              {pago && <PaymentResult result={pago} assigned={task.status !== "open"} />}
              {paymentInReview && (
                <p className="mt-4 border-l-2 border-status-pending bg-status-pending/[0.08] px-4 py-3 text-[14px] text-night">
                  {paymentInReview.status === "processing"
                    ? "Tu pago con Mercado Pago está en proceso. Mientras se acredita no puedes elegir otra propuesta."
                    : "Estamos verificando tu comprobante. Mientras tanto no puedes elegir otra propuesta."}
                </p>
              )}
              {!proposals.length && (
                <p className="mt-4 rounded-md border border-dashed border-night/20 px-5 py-8 text-center text-[14px] text-night/55">
                  Aún no has recibido propuestas. Te avisaremos aquí y en tus notificaciones.
                </p>
              )}
              <div className="mt-4 flex flex-col gap-3">
                {proposals.map((proposal) => {
                  const advisorProfile = profileByAdvisor.get(proposal.advisor_id);
                  const blocked = Boolean(paymentInReview && paymentInReview.proposal_id !== proposal.id);
                  const pt = PROPOSAL_TONE[proposal.status] ?? { label: proposal.status, tone: "muted" as Tone };
                  return (
                    <article id={`propuesta-${proposal.id}`} key={proposal.id} className={`${card} scroll-mt-24 flex flex-col gap-3 target:ring-2 target:ring-brand`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-[2rem] leading-none text-night">{formatMoney(proposal.price)}</p>
                          <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-night/45">Enviada {timeAgo(proposal.created_at)}</p>
                        </div>
                        <Badge tone={pt.tone}>{pt.label}</Badge>
                      </div>
                      {advisorProfile && (
                        <div className="flex flex-col gap-1.5 border-l-2 border-brand/50 pl-3 text-[13.5px] text-night/65">
                          <span className="flex items-center gap-2 font-semibold text-night">
                            {names.get(proposal.advisor_id) ?? "Asesor"}
                            {Number(advisorProfile.rating_avg) > 0 && (
                              <span className="inline-flex items-center gap-0.5 font-normal text-night/70">
                                <Star className="size-3.5 fill-status-pending text-status-pending" />
                                {Number(advisorProfile.rating_avg).toFixed(1)}
                              </span>
                            )}
                          </span>
                          {advisorProfile.subjects?.length > 0 && <span>{advisorProfile.subjects.join(" · ")}</span>}
                          {advisorProfile.bio && <span className="leading-relaxed">{advisorProfile.bio}</span>}
                        </div>
                      )}
                      {proposal.message && <p className="text-[14px] leading-relaxed text-night/75">“{proposal.message}”</p>}
                      {proposal.status === "pending" && task.status === "open" && !blocked && (
                        <ProposalActions
                          proposalId={proposal.id}
                          studentId={viewer.id}
                          payment={paymentByProposal.get(proposal.id) ?? null}
                          mercadoPago={mercadoPagoEnabled()}
                        />
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {isParticipant && (
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <MessageThread taskId={task.id} currentUserId={viewer.id} names={Object.fromEntries(names)} initialMessages={initialMessages ?? undefined} />
          </aside>
        )}
      </div>
    </Page>
  );
}

// Resultado al volver del checkout de Mercado Pago (?pago=...). El estado
// real ya se sincronizó en /api/payments/mercadopago/return; si la tarea ya
// quedó asignada, eso manda sobre el parámetro.
function PaymentResult({ result, assigned }: { result: string; assigned: boolean }) {
  const ok = { tone: "border-status-completed bg-status-completed/[0.08]", text: "¡Pago aprobado! La propuesta quedó aceptada y tu asesor ya puede empezar." };
  const map: Record<string, { tone: string; text: string }> = {
    aprobado: ok,
    pendiente: { tone: "border-status-pending bg-status-pending/[0.08]", text: "Tu pago quedó en proceso. Cuando Mercado Pago lo acredite, la propuesta se aceptará sola." },
    verificando: { tone: "border-status-pending bg-status-pending/[0.08]", text: "Estamos confirmando tu pago con Mercado Pago. Actualiza la página en unos minutos." },
    rechazado: { tone: "border-status-rejected bg-status-rejected/[0.06]", text: "Mercado Pago no aprobó el pago. Puedes intentarlo con otra tarjeta o método." },
    cancelado: { tone: "border-night/30 bg-night/[0.04]", text: "No se completó el pago. Puedes intentarlo cuando quieras." },
    devuelto: { tone: "border-status-rejected bg-status-rejected/[0.06]", text: "Esta solicitud ya no estaba disponible para esa propuesta, así que te devolvimos el pago completo." },
  };
  const m = assigned && ["aprobado", "pendiente", "verificando"].includes(result) ? ok : map[result];
  if (!m) return null;
  return (
    <p role="status" className={`mt-4 border-l-2 px-4 py-3 text-[14px] text-night ${m.tone}`}>
      {m.text}
    </p>
  );
}
