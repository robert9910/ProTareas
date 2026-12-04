-- Fase 12: editar/retirar propuestas, perfil mínimo para proponer y avisos
-- al estudiante (auditoría del 3 dic 2026: TEC-08, UX-10, UX-07).

-- ═════════════════════════════════════════════
-- 1. Editar propuesta: solo precio y mensaje
-- ═════════════════════════════════════════════
-- La policy de 0007 deja al asesor editar su propuesta pendiente, pero no
-- limitaba las columnas: podía cambiar task_id y "mover" su propuesta a
-- otra solicitud. Ahora el cliente solo puede actualizar price, message
-- y status (este último lo usa el estudiante para rechazar; las policies
-- siguen decidiendo quién y a qué valor).
revoke update on public.proposals from anon, authenticated;
grant update (price, message, status) on public.proposals to authenticated;

-- Tampoco se edita mientras el estudiante la está pagando: cambiar el
-- precio a media compra haría que el pago no coincida.
drop policy if exists "Advisor can edit own pending proposal" on public.proposals;
create policy "Advisor can edit own pending proposal"
  on public.proposals for update
  using (
    auth.uid() = advisor_id
    and status = 'pending'
    and not exists (
      select 1 from public.payments pay
      where pay.proposal_id = proposals.id and pay.status in ('pending_review', 'processing', 'approved')
    )
  )
  with check (auth.uid() = advisor_id and status = 'pending' and price > 0);

-- ═════════════════════════════════════════════
-- 2. Retirar propuesta
-- ═════════════════════════════════════════════
-- Solo pendiente y sin ningún pago registrado: payments.proposal_id es
-- "on delete cascade" y no queremos borrar el historial de un intento.
create policy "Advisor can withdraw own pending proposal"
  on public.proposals for delete
  using (
    auth.uid() = advisor_id
    and status = 'pending'
    and not exists (select 1 from public.payments pay where pay.proposal_id = proposals.id)
  );

-- ═════════════════════════════════════════════
-- 3. Perfil mínimo para proponer
-- ═════════════════════════════════════════════
-- Antes se podía proponer con el perfil vacío. Ahora hace falta al menos
-- una materia y una descripción de 30 caracteres. Se suma a las reglas de
-- 0011 (solicitud abierta, propia no, sin vencer).
drop policy if exists "Advisors can insert own proposals" on public.proposals;
create policy "Advisors can insert own proposals"
  on public.proposals for insert
  with check (
    auth.uid() = advisor_id
    and exists (
      select 1 from public.tasks t
      where t.id = task_id
        and t.status = 'open'
        and t.student_id <> auth.uid()
        and (t.due_date is null or t.due_date + interval '30 hours' > now())
    )
    and exists (
      select 1 from public.advisor_profiles ap
      where ap.user_id = auth.uid()
        and cardinality(ap.subjects) > 0
        and char_length(btrim(coalesce(ap.bio, ''))) >= 30
    )
  );

-- ═════════════════════════════════════════════
-- 4. Avisos al estudiante
-- ═════════════════════════════════════════════
-- Reutiliza el número de notification_settings (privado, RLS por dueño).
-- Columna nueva porque es una preferencia distinta a la del asesor
-- (notify_new_tasks): el estudiante decide si quiere un WhatsApp cada vez
-- que recibe una propuesta.
alter table public.notification_settings
  add column if not exists notify_proposals boolean not null default true;
