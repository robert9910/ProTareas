-- Fase 9: Mercado Pago (Checkout Pro) junto al pago manual con comprobante.
--
-- Por qué cada cambio:
-- * status 'processing': Mercado Pago reporta pagos que aún no se acreditan
--   (OXXO, transferencia SPEI, revisión antifraude). No es 'pending_review'
--   porque ese estado es la cola del admin para comprobantes manuales.
-- * status 'refunded': si llega un pago aprobado para una solicitud que ya
--   se asignó (o por un monto incorrecto), el servidor lo devuelve.
-- * provider / mp_payment_id / mp_status / paid_at: saber de dónde vino el
--   pago, conciliarlo con Mercado Pago y no procesar dos veces el mismo aviso.
-- * accept_paid_proposal(): aceptar propuesta + asignar tarea + rechazar las
--   demás en UNA transacción con bloqueo, para que dos avisos simultáneos (o
--   dos propuestas pagadas a la vez) no asignen la misma tarea dos veces.

alter table public.payments drop constraint if exists payments_status_check;
alter table public.payments
  add constraint payments_status_check
  check (status in ('pending_review', 'processing', 'approved', 'rejected', 'refunded'));

alter table public.payments
  add column if not exists provider text not null default 'manual'
    check (provider in ('manual', 'mercadopago')),
  add column if not exists mp_payment_id text,
  add column if not exists mp_status text,
  add column if not exists paid_at timestamptz;

create index if not exists payments_mp_payment_id_idx on public.payments (mp_payment_id);

-- Todas las escrituras en payments las hace el servidor con la service role
-- (submit-proof, revisión del admin y Mercado Pago). La política de insert
-- para el estudiante (0004) permitía crear filas con cualquier estado desde
-- el navegador, por ejemplo un pago 'approved' falso; ya no se necesita.
drop policy if exists "Task owner can create payment" on public.payments;

create or replace function public.accept_paid_proposal(p_proposal_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_task_id uuid;
  v_task_status text;
  v_proposal_status text;
begin
  select task_id into v_task_id from proposals where id = p_proposal_id;
  if v_task_id is null then
    return 'conflict';
  end if;

  -- Siempre se bloquea primero la tarea: serializa cualquier aceptación
  -- sobre la misma solicitud y evita bloqueos cruzados.
  select status into v_task_status from tasks where id = v_task_id for update;
  select status into v_proposal_status from proposals where id = p_proposal_id for update;

  if v_proposal_status = 'accepted' and v_task_status in ('assigned', 'completed') then
    return 'already';
  end if;
  if v_proposal_status <> 'pending' or v_task_status <> 'open' then
    return 'conflict';
  end if;

  update proposals set status = 'accepted' where id = p_proposal_id;
  update tasks set status = 'assigned' where id = v_task_id;
  update proposals set status = 'rejected'
    where task_id = v_task_id and status = 'pending' and id <> p_proposal_id;

  return 'accepted';
end;
$$;

revoke all on function public.accept_paid_proposal(uuid) from public, anon, authenticated;
grant execute on function public.accept_paid_proposal(uuid) to service_role;
