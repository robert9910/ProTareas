-- Fase 11: solicitudes válidas (hallazgos TEC-01, TEC-02, TEC-03, TEC-04
-- de la auditoría del 3 dic 2026). Las mismas reglas están en la interfaz
-- (src/lib/tasks.ts); aquí se garantizan aunque alguien llame a la API
-- directo. No modifica datos existentes.

-- ═════════════════════════════════════════════
-- 1. Publicar: solo estudiantes, presupuesto mínimo y fecha futura
-- ═════════════════════════════════════════════
-- Antes cualquier cuenta (también asesores) podía insertar tareas con
-- presupuesto $0 y fecha límite en el pasado.
drop policy if exists "Students can insert own tasks" on public.tasks;
create policy "Students can insert own tasks"
  on public.tasks for insert
  with check (
    auth.uid() = student_id
    and status = 'open'
    and exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'student')
    and (budget is null or budget >= 50)
    and (due_date is null or due_date >= current_date)
  );

-- Al editar se mantienen las mismas reglas; cancelar siempre se permite
-- (p. ej. una solicitud vieja de $0 o ya vencida).
drop policy if exists "Students can update own open tasks" on public.tasks;
create policy "Students can update own open tasks"
  on public.tasks for update
  using (auth.uid() = student_id and status = 'open')
  with check (
    auth.uid() = student_id
    and (
      status = 'cancelled'
      or (
        status = 'open'
        and (budget is null or budget >= 50)
        and (due_date is null or due_date >= current_date)
      )
    )
  );

-- ═════════════════════════════════════════════
-- 2. Propuestas: no sobre solicitudes vencidas
-- ═════════════════════════════════════════════
-- due_date se guarda como medianoche UTC del día elegido; la solicitud
-- vence al terminar ese día en hora del centro de México (+30 h).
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
  );

-- ═════════════════════════════════════════════
-- 3. Archivos: los formatos que promete la portada
-- ═════════════════════════════════════════════
-- SPSS (.sav), R, Python, AutoCAD (.dwg), SolidWorks, etc. no tienen un
-- tipo MIME estándar: el navegador los sube como application/octet-stream.
-- Los dos buckets aceptan la misma lista.
update storage.buckets
set file_size_limit = 52428800, -- 50 MB
    allowed_mime_types = array[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/zip', 'application/x-zip-compressed',
      'text/plain', 'text/csv',
      'image/png', 'image/jpeg', 'image/webp', 'image/gif',
      'application/octet-stream'
    ]
where id in ('task-files', 'deliverables');
