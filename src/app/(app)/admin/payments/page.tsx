import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Banknote } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";
import { PaymentReviewActions } from "@/components/PaymentReviewActions";
import { PayoutForm } from "@/components/admin/PayoutForm";
import { RefundButton } from "@/components/admin/RefundButton";
import { Badge, Eyebrow, Page } from "@/components/dashboard/ui";
import { formatDate, formatMoney } from "@/lib/dashboard/format";
import type { Tone } from "@/lib/dashboard/types";
import { card } from "@/lib/ui";
import { advisorNet, commissionOf, COMMISSION_LABEL } from "@/lib/fees";

export const metadata: Metadata = { title: "Pagos y asesores" };

// Panel de dinero del admin. Todo se lee con la service role después de
// validar que la sesión es del admin (además del filtro del middleware).

type Payment = {
  id: string;
  task_id: string;
  student_id: string;
  advisor_id: string;
  amount: number;
  status: string;
  provider: string | null;
  mp_payment_id: string | null;
  proof_image_path: string | null;
  paid_at: string | null;
  created_at: string;
  payout_amount: number | null;
  payout_at: string | null;
  payout_note: string | null;
};

const TABS = [
  { key: "revisar", label: "Por revisar" },
  { key: "recibidos", label: "Pagos recibidos" },
  { key: "asesores", label: "Pagos a asesores" },
  { key: "devoluciones", label: "Devoluciones" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

const TASK_LABEL: Record<string, { label: string; tone: Tone }> = {
  open: { label: "Abierta", tone: "open" },
  assigned: { label: "En curso", tone: "progress" },
  completed: { label: "Cerrado", tone: "done" },
  cancelled: { label: "Cancelado", tone: "muted" },
};

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) redirect("/dashboard");

  const { tab: rawTab } = await searchParams;
  const tab: TabKey = TABS.some((t) => t.key === rawTab) ? (rawTab as TabKey) : "revisar";

  const admin = createAdminClient();
  const { data } = await admin
    .from("payments")
    .select(
      "id, task_id, student_id, advisor_id, amount, status, provider, mp_payment_id, proof_image_path, paid_at, created_at, payout_amount, payout_at, payout_note"
    )
    .in("status", ["pending_review", "processing", "approved", "refunded"])
    .order("created_at", { ascending: false })
    .limit(1000);
  const payments = (data ?? []) as Payment[];

  const taskIds = [...new Set(payments.map((p) => p.task_id))];
  const userIds = [...new Set(payments.flatMap((p) => [p.student_id, p.advisor_id]))];
  const [{ data: tasks }, { data: users }, { data: profiles }] = await Promise.all([
    taskIds.length ? admin.from("tasks").select("id, subject, status").in("id", taskIds) : Promise.resolve({ data: [] }),
    userIds.length ? admin.from("users").select("id, email").in("id", userIds) : Promise.resolve({ data: [] }),
    userIds.length
      ? admin.from("public_profiles").select("user_id, display_name").in("user_id", userIds)
      : Promise.resolve({ data: [] }),
  ]);
  const taskById = new Map((tasks ?? []).map((t) => [t.id as string, t as { id: string; subject: string; status: string }]));
  const emailById = new Map((users ?? []).map((u) => [u.id as string, u.email as string]));
  const nameById = new Map((profiles ?? []).map((p) => [p.user_id as string, p.display_name as string | null]));
  const who = (id: string) => {
    const name = nameById.get(id);
    const email = emailById.get(id);
    return name ? `${name} · ${email ?? ""}` : (email ?? "—");
  };

  const toReview = payments.filter((p) => p.status === "pending_review").reverse();
  const processing = payments.filter((p) => p.status === "processing");
  const received = payments.filter((p) => p.status === "approved");
  const refunded = payments.filter((p) => p.status === "refunded");
  const owed = received.filter((p) => !p.payout_at && taskById.get(p.task_id)?.status === "completed");
  const inProgress = received.filter((p) => !p.payout_at && taskById.get(p.task_id)?.status === "assigned");
  const paidOut = received.filter((p) => p.payout_at).sort((a, b) => (b.payout_at ?? "").localeCompare(a.payout_at ?? ""));

  const sum = (rows: Payment[], f: (p: Payment) => number) => rows.reduce((s, p) => s + f(p), 0);
  const owedByAdvisor = new Map<string, { total: number; count: number }>();
  for (const p of owed) {
    const cur = owedByAdvisor.get(p.advisor_id) ?? { total: 0, count: 0 };
    owedByAdvisor.set(p.advisor_id, { total: cur.total + advisorNet(Number(p.amount)), count: cur.count + 1 });
  }

  const counts: Record<TabKey, number> = {
    revisar: toReview.length,
    recibidos: received.length,
    asesores: owed.length,
    devoluciones: refunded.length,
  };

  const proofUrls = new Map<string, string>();
  if (tab === "revisar") {
    for (const p of toReview) {
      if (!p.proof_image_path) continue;
      const { data: signed } = await admin.storage.from("payment-proofs").createSignedUrl(p.proof_image_path, 60 * 30);
      if (signed?.signedUrl) proofUrls.set(p.id, signed.signedUrl);
    }
  }

  const meta = (p: Payment) => {
    const task = taskById.get(p.task_id);
    const ts = TASK_LABEL[task?.status ?? ""] ?? { label: task?.status ?? "—", tone: "muted" as Tone };
    return (
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-semibold text-night">{task?.subject ?? "Solicitud"}</span>
          <Badge tone={ts.tone}>{ts.label}</Badge>
        </div>
        <div className="flex flex-col gap-0.5 text-[13px] text-night/60">
          <span>Estudiante: {who(p.student_id)}</span>
          <span>Asesor: {who(p.advisor_id)}</span>
          <span>
            {p.provider === "mercadopago" ? `Mercado Pago${p.mp_payment_id ? ` · folio ${p.mp_payment_id}` : ""}` : "Transferencia"} ·{" "}
            {formatDate(p.paid_at ?? p.created_at)}
          </span>
        </div>
      </div>
    );
  };

  const empty = (children: string) => (
    <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-night/20 px-5 py-14 text-center">
      <Banknote className="size-6 text-night/35" />
      <p className="max-w-sm text-[14px] text-night/55">{children}</p>
    </div>
  );

  return (
    <Page>
      <Eyebrow>Administración</Eyebrow>
      <h1 className="mt-2 font-display text-[2.4rem] leading-none tracking-[-0.01em] text-night sm:text-[3rem]">Dinero</h1>

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: "Cobrado (aprobado)", value: formatMoney(sum(received, (p) => Number(p.amount))) },
          { label: "Por pagar a asesores", value: formatMoney(sum(owed, (p) => advisorNet(Number(p.amount)))) },
          { label: "Pagado a asesores", value: formatMoney(sum(paidOut, (p) => Number(p.payout_amount ?? 0))) },
          { label: `Comisión (${COMMISSION_LABEL}) de lo cobrado`, value: formatMoney(sum(received, (p) => commissionOf(Number(p.amount)))) },
          { label: "Devuelto", value: formatMoney(sum(refunded, (p) => Number(p.amount))) },
        ].map((s) => (
          <div key={s.label} className={card}>
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-night/45">{s.label}</dt>
            <dd className="mt-2 font-display text-[1.7rem] leading-none text-night">{s.value}</dd>
          </div>
        ))}
      </dl>

      <nav aria-label="Secciones" className="mt-8 flex gap-1 overflow-x-auto border-b border-night/10">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/payments?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-[13.5px] font-semibold transition ${
              tab === t.key ? "border-night text-night" : "border-transparent text-night/50 hover:text-night"
            }`}
          >
            {t.label} <span className="font-mono text-[11px] text-night/45">{counts[t.key]}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-6 flex flex-col gap-3">
        {tab === "revisar" && (
          <>
            {!toReview.length && empty("No hay comprobantes de transferencia por revisar.")}
            {toReview.map((p) => (
              <article key={p.id} className={`${card} flex flex-col gap-3`}>
                <div className="flex items-start justify-between gap-3">
                  {meta(p)}
                  <span className="font-display text-[1.6rem] leading-none text-night">{formatMoney(p.amount)}</span>
                </div>
                {proofUrls.get(p.id) && (
                  <a href={proofUrls.get(p.id)} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={proofUrls.get(p.id)} alt="Comprobante de pago" className="max-h-80 w-auto rounded-md border border-night/10 object-contain" />
                  </a>
                )}
                <PaymentReviewActions paymentId={p.id} />
              </article>
            ))}
            {processing.length > 0 && (
              <p className="text-[13px] text-night/55">
                {processing.length} {processing.length === 1 ? "pago" : "pagos"} de Mercado Pago en proceso de acreditación; se aprueban solos.
              </p>
            )}
          </>
        )}

        {tab === "recibidos" && (
          <>
            {!received.length && empty("Aún no hay pagos aprobados.")}
            {received.map((p) => {
              const task = taskById.get(p.task_id);
              return (
                <article key={p.id} className={`${card} flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between`}>
                  {meta(p)}
                  <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <span className="font-display text-[1.6rem] leading-none text-night">{formatMoney(p.amount)}</span>
                    {p.payout_at && <span className="text-[12.5px] text-night/55">Asesor pagado {formatDate(p.payout_at)}</span>}
                    <RefundButton
                      paymentId={p.id}
                      provider={p.provider ?? "manual"}
                      paidOut={Boolean(p.payout_at)}
                      taskStatus={task?.status ?? ""}
                    />
                  </div>
                </article>
              );
            })}
          </>
        )}

        {tab === "asesores" && (
          <>
            {owedByAdvisor.size > 0 && (
              <section className={card}>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-night/45">Total por asesor</p>
                <ul className="mt-3 flex flex-col divide-y divide-night/10">
                  {[...owedByAdvisor.entries()]
                    .sort((a, b) => b[1].total - a[1].total)
                    .map(([id, o]) => (
                      <li key={id} className="flex items-center justify-between gap-3 py-2 text-[14px]">
                        <span className="min-w-0 truncate text-night">{who(id)}</span>
                        <span className="shrink-0 font-semibold text-night">
                          {formatMoney(o.total)} <span className="font-normal text-night/50">· {o.count} {o.count === 1 ? "proyecto" : "proyectos"}</span>
                        </span>
                      </li>
                    ))}
                </ul>
              </section>
            )}

            <h2 className="mt-2 font-display text-[1.6rem] leading-none text-night">Por pagar</h2>
            <p className="-mt-1 text-[13px] text-night/55">
              Proyectos cerrados por el estudiante. Paga al asesor por transferencia lo cobrado menos la comisión del {COMMISSION_LABEL} y regístralo aquí con el monto que le enviaste.
            </p>
            {!owed.length && empty("No hay pagos pendientes a asesores.")}
            {owed.map((p) => (
              <article key={p.id} className={`${card} flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between`}>
                {meta(p)}
                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  <span className="text-[12.5px] text-night/55">
                    Cobrado {formatMoney(p.amount)} · comisión {formatMoney(commissionOf(Number(p.amount)))}
                  </span>
                  <span className="font-display text-[1.6rem] leading-none text-night">{formatMoney(advisorNet(Number(p.amount)))}</span>
                  <PayoutForm paymentId={p.id} suggested={advisorNet(Number(p.amount))} max={Number(p.amount)} />
                </div>
              </article>
            ))}

            {inProgress.length > 0 && (
              <p className="text-[13px] text-night/55">
                {inProgress.length} {inProgress.length === 1 ? "proyecto pagado sigue" : "proyectos pagados siguen"} en curso (
                {formatMoney(sum(inProgress, (p) => advisorNet(Number(p.amount))))} para asesores); se podrán pagar cuando el estudiante apruebe la entrega.
              </p>
            )}

            {paidOut.length > 0 && (
              <>
                <h2 className="mt-4 font-display text-[1.6rem] leading-none text-night">Ya pagados</h2>
                {paidOut.map((p) => (
                  <article key={p.id} className={`${card} flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between`}>
                    {meta(p)}
                    <div className="flex shrink-0 flex-col items-start gap-1 text-[13px] text-night/60 sm:items-end">
                      <span className="font-display text-[1.4rem] leading-none text-night">{formatMoney(p.payout_amount)}</span>
                      <span>Pagado {formatDate(p.payout_at)}</span>
                      {p.payout_note && <span className="max-w-xs text-right">{p.payout_note}</span>}
                    </div>
                  </article>
                ))}
              </>
            )}
          </>
        )}

        {tab === "devoluciones" && (
          <>
            {!refunded.length && empty("No hay devoluciones registradas.")}
            {refunded.map((p) => (
              <article key={p.id} className={`${card} flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between`}>
                {meta(p)}
                <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                  <span className="font-display text-[1.6rem] leading-none text-night">{formatMoney(p.amount)}</span>
                  <Badge tone="alert">Devuelto</Badge>
                  {p.payout_at && <span className="text-[12.5px] font-semibold text-[#b91c1c]">Se había pagado al asesor</span>}
                </div>
              </article>
            ))}
          </>
        )}
      </div>
    </Page>
  );
}
