-- Fase: notificaciones por WhatsApp cuando se publica una tarea.

-- ─────────────────────────────────────────────
-- notification_settings: número de WhatsApp de cada usuario.
-- Va en una tabla aparte (y no en advisor_profiles) porque
-- advisor_profiles es visible para cualquier usuario autenticado y
-- el teléfono no debe quedar expuesto a los estudiantes. Aquí cada
-- quien solo puede ver y editar su propia fila; el servidor lee los
-- números con la service role al enviar notificaciones.
-- ─────────────────────────────────────────────
create table if not exists public.notification_settings (
  user_id uuid primary key references public.users (id) on delete cascade,
  whatsapp_phone text check (whatsapp_phone is null or whatsapp_phone ~ '^[0-9]{10,15}$'),
  notify_new_tasks boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.notification_settings enable row level security;

create policy "Users can view own notification settings"
  on public.notification_settings for select
  using (auth.uid() = user_id);

create policy "Users can insert own notification settings"
  on public.notification_settings for insert
  with check (auth.uid() = user_id);

create policy "Users can update own notification settings"
  on public.notification_settings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─────────────────────────────────────────────
-- task_notifications: registro de qué tareas ya se notificaron.
-- Sirve para no notificar dos veces la misma tarea y para limitar
-- cuántas notificaciones puede disparar un estudiante por hora.
-- Sin policies: solo la service role (servidor) lee y escribe aquí.
-- ─────────────────────────────────────────────
create table if not exists public.task_notifications (
  task_id uuid primary key references public.tasks (id) on delete cascade,
  student_id uuid not null references public.users (id) on delete cascade,
  recipients integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists task_notifications_student_created_idx
  on public.task_notifications (student_id, created_at desc);

alter table public.task_notifications enable row level security;
