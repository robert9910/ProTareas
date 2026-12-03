-- Fase 10: endurecimiento de RLS, nombres visibles entre participantes,
-- entregas con archivos y control de pagos a asesores.

-- ═════════════════════════════════════════════
-- 1. RLS: propuestas solo sobre solicitudes abiertas
-- ═════════════════════════════════════════════
-- Antes solo se validaba quién insertaba; un asesor podía proponer en una
-- tarea ya asignada llamando a la API directo. La app ya lo impedía en el
-- servidor (submitProposal); ahora también la base.
drop policy if exists "Advisors can insert own proposals" on public.proposals;
create policy "Advisors can insert own proposals"
  on public.proposals for insert
  with check (
    auth.uid() = advisor_id
    and exists (
      select 1 from public.tasks t
      where t.id = task_id and t.status = 'open' and t.student_id <> auth.uid()
    )
  );

-- ═════════════════════════════════════════════
-- 2. RLS: el estudiante solo edita/cancela su tarea mientras siga abierta
-- ═════════════════════════════════════════════
-- La policy de 0004 no revisaba el estado ACTUAL (using): un estudiante
-- podía devolver a 'open' o 'cancelled' una tarea ya pagada y asignada.
drop policy if exists "Students can update own open tasks" on public.tasks;
create policy "Students can update own open tasks"
  on public.tasks for update
  using (auth.uid() = student_id and status = 'open')
  with check (auth.uid() = student_id and status in ('open', 'cancelled'));

-- ═════════════════════════════════════════════
-- 3. Nombres visibles entre participantes
-- ═════════════════════════════════════════════
-- El nombre vive en auth.users (user_metadata.full_name), que nadie más
-- puede leer. Esta tabla guarda solo una versión corta ("Ana T.") y solo
-- la ve: uno mismo, el estudiante de una solicitud en la que el asesor
-- propuso, y ese asesor. Asesores sin propuesta no ven al estudiante.
create table if not exists public.public_profiles (
  user_id uuid primary key references public.users (id) on delete cascade,
  display_name text,
  updated_at timestamptz not null default now()
);

alter table public.public_profiles enable row level security;

create policy "Participants can view each other's display name"
  on public.public_profiles for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1
      from public.proposals p
      join public.tasks t on t.id = p.task_id
      where (t.student_id = auth.uid() and p.advisor_id = public_profiles.user_id)
         or (p.advisor_id = auth.uid() and t.student_id = public_profiles.user_id)
    )
  );
-- Sin policies de insert/update: la tabla la mantiene el trigger.

-- "Ana Torres López" → "Ana T." (nombre + inicial del primer apellido).
create or replace function public.short_display_name(full_name text)
returns text
language sql
immutable
as $$
  with n as (select regexp_replace(btrim(coalesce(full_name, '')), '\s+', ' ', 'g') as v)
  select case
    when v = '' then null
    when split_part(v, ' ', 2) = '' then v
    else split_part(v, ' ', 1) || ' ' || upper(left(split_part(v, ' ', 2), 1)) || '.'
  end
  from n;
$$;

create or replace function public.sync_public_profile()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- handle_new_user (trigger on_auth_user_created) corre antes por orden
  -- alfabético y crea public.users; si no existe, no hay nada que sincronizar.
  if not exists (select 1 from public.users where id = new.id) then
    return new;
  end if;
  insert into public.public_profiles (user_id, display_name)
  values (new.id, public.short_display_name(new.raw_user_meta_data ->> 'full_name'))
  on conflict (user_id) do update
    set display_name = excluded.display_name, updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_profile_sync on auth.users;
create trigger on_auth_user_profile_sync
  after insert or update of raw_user_meta_data on auth.users
  for each row execute function public.sync_public_profile();

-- Cuentas existentes.
insert into public.public_profiles (user_id, display_name)
select u.id, public.short_display_name(a.raw_user_meta_data ->> 'full_name')
from public.users u
join auth.users a on a.id = u.id
on conflict (user_id) do update set display_name = excluded.display_name, updated_at = now();

-- ═════════════════════════════════════════════
-- 4. Entregas con archivos y correcciones
-- ═════════════════════════════════════════════
-- Flujo: el asesor sube una entrega (versión 1, 2, …) → el estudiante la
-- aprueba (la tarea pasa a 'completed') o pide cambios (el asesor sube otra
-- versión). Todas las escrituras las hace el servidor con la service role
-- después de validar la sesión; el cliente solo lee.
create table if not exists public.deliverables (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  advisor_id uuid not null references public.users (id) on delete cascade,
  version int not null,
  note text check (char_length(note) <= 2000),
  files jsonb not null default '[]'::jsonb, -- [{ path, name, size }]
  status text not null default 'submitted'
    check (status in ('submitted', 'changes_requested', 'approved')),
  feedback text check (char_length(feedback) <= 2000),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (task_id, version)
);

create index if not exists deliverables_task_id_idx on public.deliverables (task_id);

alter table public.deliverables enable row level security;

create policy "Student owner or delivering advisor can view deliverables"
  on public.deliverables for select
  using (
    advisor_id = auth.uid()
    or exists (select 1 from public.tasks t where t.id = task_id and t.student_id = auth.uid())
  );

-- Cerrar la tarea ahora lo decide el estudiante al aprobar la entrega.
-- Antes el asesor podía marcarla 'completed' por su cuenta.
drop policy if exists "Accepted advisor can complete assigned task" on public.tasks;

-- Bucket privado. Ruta: {task_id}/{carpeta aleatoria}/{archivo}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'deliverables', 'deliverables', false, 52428800, -- 50 MB por archivo
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip', 'application/x-zip-compressed',
    'text/plain', 'text/csv',
    'image/png', 'image/jpeg', 'image/webp',
    'application/octet-stream' -- .sav, .py, .ipynb, etc.
  ]
)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Accepted advisor can upload deliverable files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'deliverables'
    and exists (
      select 1
      from public.tasks t
      join public.proposals p on p.task_id = t.id
      where t.id::text = (storage.foldername(name))[1]
        and t.status = 'assigned'
        and p.advisor_id = auth.uid()
        and p.status = 'accepted'
    )
  );

create policy "Task student or accepted advisor can read deliverable files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'deliverables'
    and exists (
      select 1 from public.tasks t
      where t.id::text = (storage.foldername(name))[1]
        and (
          t.student_id = auth.uid()
          or exists (
            select 1 from public.proposals p
            where p.task_id = t.id and p.advisor_id = auth.uid() and p.status = 'accepted'
          )
        )
    )
  );

-- ═════════════════════════════════════════════
-- 5. Pagos a asesores
-- ═════════════════════════════════════════════
-- El dinero entra a la cuenta del negocio y se le paga al asesor por fuera
-- (transferencia). Estas columnas registran ese pago para llevar el control
-- de lo que se debe. Solo el admin las escribe (service role); el asesor
-- las puede leer en sus propios pagos (policy existente de select).
alter table public.payments
  add column if not exists payout_amount numeric(10, 2),
  add column if not exists payout_at timestamptz,
  add column if not exists payout_note text check (char_length(payout_note) <= 500);
