# Modelo de datos — ProTareas (Supabase / Postgres)

Basado en lectura íntegra de `supabase/migrations/0001` a `0008`. Todas las tablas tienen RLS **habilitado**; donde no se listan políticas, el acceso por defecto es denegar-todo para el cliente (solo la service role puede tocarlas).

## `public.users`
Perfil público 1:1 con `auth.users`. `id`, `email`, `role` (`student`|`advisor`, CHECK), `created_at`.
- Trigger `handle_new_user` (en `auth.users` insert) crea la fila automáticamente leyendo `raw_user_meta_data->>'role'`.
- RLS: cada quien ve/edita solo su propia fila (`auth.uid() = id`).
- **El rol se asigna una sola vez al registrarse y no hay UI para cambiarlo.**

## `public.advisor_profiles`
`id`, `user_id` (único), `subjects text[]`, `bio`, `hourly_rate`, `availability jsonb`, `rating_avg` (actualizado por trigger).
- RLS: **legible por cualquier usuario autenticado** (`to authenticated using (true)`) — intencional, los estudiantes necesitan ver perfiles de asesores. Insert/update solo del propio dueño.

## `public.tasks`
`id`, `student_id`, `subject`, `description`, `file_url`, `due_date`, `budget`, `status` (`open`|`assigned`|`completed`|`cancelled`), `created_at`.
- RLS select: legible por cualquier autenticado.
- RLS insert (`0011`): solo cuentas con `users.role = 'student'`, `status = 'open'`, `budget` nulo o ≥ 50 y `due_date` nula o ≥ hoy.
- RLS update: el estudiante dueño solo puede editarla o cancelarla mientras **siga** `open` (`0010`; antes `0004` no revisaba el estado actual). Desde `0011`, editar mantiene las reglas de presupuesto y fecha; cancelar siempre se permite. Desde `0010` el asesor ya no puede pasarla a `completed`: la cierra el servidor cuando el estudiante aprueba una entrega.
- RLS delete: el estudiante dueño solo puede borrarla mientras siga `open` (endurecido en `0007`; antes se podía borrar una tarea ya pagada, arrastrando en cascada pagos/mensajes/reseñas).

## `public.proposals`
`id`, `task_id`, `advisor_id`, `price`, `message`, `status` (`pending`|`accepted`|`rejected`), `created_at`, `unique(task_id, advisor_id)`.
- RLS select: el asesor que la hizo o el dueño de la tarea.
- RLS insert: `auth.uid() = advisor_id`, `advisor_id` distinto del `student_id` de la tarea (`0007`) **y** la tarea debe estar `open` (`0010`) y no vencida: `due_date` nula o `due_date + 30 h > now()` (`0011`). Desde `0012` el asesor además necesita `advisor_profiles` con al menos una materia y `bio` de 30 caracteres o más.
- RLS update: el asesor puede editar su propia propuesta **solo mientras siga `pending`**, y no puede cambiarle el `status` (endurecido en `0007` — este era el hallazgo **crítico**: antes un asesor podía poner su propia propuesta en `accepted` directo contra Supabase, sin pasar por pago ni admin). El estudiante solo puede rechazar una propuesta que siga `pending` (no una ya aceptada/pagada). Desde `0012`: privilegio de columna `grant update (price, message, status)` (ya no se puede cambiar `task_id`), el asesor no edita mientras haya un pago `pending_review`/`processing`/`approved`, y `price > 0`.
- RLS delete (`0012`): el asesor puede retirar su propuesta `pending` si no tiene ningún pago registrado.
- El paso a `accepted` **solo** lo hace la ruta `/api/payments/[id]/review` con la service role key, tras aprobar un comprobante.

## `public.messages`
`id`, `task_id`, `sender_id`, `content`, `created_at`. Tabla con Realtime habilitado (`supabase_realtime` publication, `0003`).
- Función `is_task_participant(task_id)` (security definer): dueño de la tarea o asesor con propuesta en ella.
- RLS: solo participantes leen/escriben; al insertar, `sender_id` debe ser el propio usuario.
- Sin límite de longitud de contenido ni rate-limit de envío (ver auditoría, severidad baja/media).

## `public.payments`
`id`, `task_id`, `proposal_id` (único), `student_id`, `advisor_id`, `amount`, `status` (`pending_review`|`approved`|`rejected` desde `0006` — originalmente incluía estados de Mercado Pago, removidos), `proof_image_path`, `created_at`.
- RLS select: estudiante o asesor involucrados.
- RLS insert: el dueño de la tarea, sobre su propia tarea/propuesta (en la práctica la escritura real la hace la ruta de API con service role, no el cliente directo).
- Los cambios de estado (`pending_review → approved/rejected`) **solo** los hace `/api/payments/[id]/review` con service role — no hay policy de update para el cliente.
- Columnas `mp_preference_id`/`mp_payment_id` de Mercado Pago fueron eliminadas en `0006`.
- **`0009` (Mercado Pago de nuevo)**: estados `processing` y `refunded`; columnas `provider` (`manual`|`mercadopago`), `mp_payment_id`, `mp_status`, `paid_at`. Se elimina la policy de insert del estudiante (todas las escrituras son de servidor). Función `accept_paid_proposal(uuid)` (solo `service_role`) acepta propuesta + asigna tarea + rechaza las demás en una transacción con bloqueo.

- **`0010` (pagos a asesores)**: columnas `payout_amount`, `payout_at`, `payout_note` (≤500). Las escribe solo `/api/admin/payouts` (service role) para registrar lo que el admin ya le transfirió al asesor. `/api/payments/[id]/refund` (admin) devuelve un pago aprobado (API de Mercado Pago o registro manual) y cancela la tarea si seguía `assigned`.

## `public.public_profiles` (nueva en `0010`)
`user_id` (PK → users), `display_name` (nombre corto, "Ana T."), `updated_at`.
- Se llena con el trigger `on_auth_user_profile_sync` (función `sync_public_profile`, security definer) al crear la cuenta o cambiar `full_name`; `short_display_name()` arma el nombre corto. Nunca guarda correo ni teléfono.
- RLS select: uno mismo, el estudiante de una solicitud en la que el asesor propuso, y ese asesor. Sin policies de escritura.

## `public.deliverables` (nueva en `0010`)
`id`, `task_id`, `advisor_id`, `version` (`unique(task_id, version)`), `note` (≤2000), `files` (jsonb `[{path, name, size}]`), `status` (`submitted`|`changes_requested`|`approved`), `feedback` (≤2000), `created_at`, `reviewed_at`.
- RLS select: el asesor que entregó o el estudiante dueño. Sin policies de escritura: las inserta/actualiza el servidor (`src/app/(app)/tasks/[id]/deliverables.ts`) tras validar sesión, rol y estado.

## `public.reviews`
`id`, `task_id` (único — una reseña por tarea), `student_id`, `advisor_id`, `rating` (1-5), `comment`, `created_at`.
- RLS select: cualquier autenticado. Insert: solo el estudiante dueño de una tarea ya `completed`.
- Trigger `update_advisor_rating` recalcula `advisor_profiles.rating_avg` en cada insert.
- No hay policy de update/delete — nadie puede editar o borrar una reseña una vez creada (ni siquiera el autor). Esto es una limitación de producto, no un hueco de seguridad.

## `public.notification_settings` (nueva en `0008`)
`user_id` (PK), `whatsapp_phone` (CHECK regex `^[0-9]{10,15}$` o null), `notify_new_tasks` (default true), `notify_proposals` (default true, `0012`: el estudiante decide si recibe WhatsApp por cada propuesta nueva), `updated_at`.
- **Deliberadamente separada de `advisor_profiles`** porque esa tabla es legible por cualquier autenticado y el teléfono no debe exponerse a estudiantes.
- RLS: cada quien ve/inserta/edita solo su propia fila. El servidor lee los números de todos los asesores con la service role al momento de notificar.

## `public.task_notifications` (nueva en `0008`)
`task_id` (PK — garantiza una sola notificación por tarea), `student_id`, `recipients` (contador), `created_at`.
- RLS habilitado **sin ninguna policy** → deny-all para el cliente; solo la service role la toca. Sirve para rate-limit (5/hora por `student_id`) y para idempotencia (insertar de nuevo con el mismo `task_id` falla por PK duplicada).

## Storage (Supabase Storage, no Postgres)

| Bucket | Público | Convención de ruta | Políticas |
|---|---|---|---|
| `task-files` | No | `{student_id}/{task_id}/{filename}` | Dueño sube/edita/borra; cualquier autenticado puede leer (los asesores necesitan verlos). Desde `0011`: 50 MB y la misma lista de tipos que `deliverables` (PDF, Office, ZIP, imágenes, texto y `octet-stream`). |
| `deliverables` | No | `{task_id}/{carpeta aleatoria}/{archivo}` | Sube solo el asesor aceptado de una tarea `assigned`; leen el estudiante dueño y ese asesor. Límite 50 MB; PDF, Office, ZIP, imágenes, texto y `octet-stream` (`0010`). |
| `payment-proofs` | No | `{student_id}/{proposal_id}/{filename}` | El estudiante dueño sube y lee su propio comprobante; el admin lee cualquiera vía service role (signed URLs). Límite 10 MB, solo imágenes (`0007`). |

## Funciones `security definer`

Todas con `set search_path = public` (evita hijacking de search_path): `handle_new_user`, `is_task_participant`, `update_advisor_rating`, `accept_paid_proposal` (`0009`), `sync_public_profile` (`0010`). Ninguna usa SQL dinámico ni concatenación de strings — no hay vector de inyección SQL identificado en triggers/funciones.

## Resumen de integridad referencial

Casi todas las FK son `on delete cascade` desde `tasks`/`users`. Esto significa que borrar un `task` arrastra sus `proposals`, `messages`, `payments`, `reviews`, `task_notifications` — por eso `0007` restringió el delete de tareas a solo `status = 'open'` (antes de que exista ningún pago/trabajo real que perder).
