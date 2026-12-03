# Auditoría de dashboards — ProTareas 2.0

Revisión del área autenticada (estudiantes y asesores) antes y después del rediseño.
Todo lo que muestra la interfaz sale de tablas reales de Supabase y respeta RLS;
lo que la base de datos no permite mostrar se documenta aquí en vez de simularse.

## 1. Lo que existía antes

| Área | Estado previo |
|---|---|
| Navegación | `NavBar` horizontal con enlaces fijos; sin versión móvil ni indicador de sección. |
| Dashboard | Bienvenida genérica con accesos directos; sin métricas, sin etapas, sin actividad. |
| `/tasks` | Lista simple; el asesor veía todas las tareas abiertas sin filtros. |
| Propuestas | Insert directo desde el cliente (`ProposalForm`), sin bloqueo de doble envío. |
| Detalle de tarea | Funcional (propuestas, pago con comprobante, chat, completar, reseña) pero sin jerarquía visual. |
| Notificaciones | No existían (ni tabla ni interfaz). |
| Nombre del usuario | Guardado en `user_metadata.full_name` al registrarse, pero no se mostraba ni se podía editar. |

## 2. Lo que se construyó

- **Estructura compartida** (`src/components/shell/`): barra lateral contraíble (preferencia guardada por dispositivo), cajón móvil accesible (Escape, cierre al navegar, enlace "saltar al contenido"), barra superior con título de sección, búsqueda, notificaciones y menú de usuario.
- **Dashboard del estudiante**: métricas (activos, publicadas, propuestas recibidas, por revisar), Mis proyectos con etapas derivadas de datos reales (Publicada → Propuestas → Pago → En desarrollo → Entregada), comparación de propuestas (precio, calificación, materias, mensaje, perfil), actividad reciente y accesos rápidos.
- **Dashboard del asesor**: métricas, oportunidades con filtros reales (texto, materia, presupuesto, fecha límite, incluir donde ya propuso, orden), Mis propuestas agrupadas por estado, proyectos activos, seguimiento de entregas (vencidos / próximos / pendientes / por calificar / completados) y completitud del perfil.
- **Centro de notificaciones**: construido a partir de eventos reales (propuestas, pagos, mensajes, entregas, reseñas, nuevas solicitudes). Distingue "Requiere tu atención" (acciones pendientes calculadas en el servidor) de los avisos informativos.
- **Nuevas páginas**: `/messages` (bandeja) y `/settings` (nombre visible).
- **Estados**: `loading.tsx` con esqueleto, `error.tsx` con reintento, estados vacíos con acción siguiente.
- **Animaciones** con `motion` y `motion-safe:`; se desactivan con `prefers-reduced-motion`.

## 3. Seguridad aplicada sin tocar migraciones

- `submitProposal` (server action en `src/app/(app)/tasks/[id]/actions.ts`) valida en el servidor: sesión, rol asesor, que la tarea exista, esté **abierta** y no sea propia, precio positivo y mensaje ≤ 2000 caracteres. Maneja el duplicado (`23505`).
- `POST /api/payments/submit-proof` ahora responde **409** si otra propuesta de la misma tarea ya tiene un comprobante en revisión (evita dos pagos simultáneos).
- Botones de envío con bloqueo de doble clic (`ProposalForm`, `DeliverableUpload`, `DeliverableReview` con confirmación).
- Las consultas usan el cliente con sesión del usuario (nunca `SUPABASE_SERVICE_ROLE_KEY`), por lo que RLS sigue filtrando: un estudiante solo ve sus tareas; un asesor solo ve tareas abiertas, sus propuestas y sus proyectos.

## 4. Lo que queda incompleto (no se inventó)

| Tema | Motivo | Qué haría falta |
|---|---|---|
| ~~Nombre del estudiante/asesor visible para la otra parte~~ | **Resuelto en `0010`**: tabla `public_profiles` con nombre corto ("Ana T.") legible solo entre participantes de una solicitud. | — |
| Estado leído/no leído de notificaciones | No existe tabla de notificaciones. El "visto" se guarda en `localStorage` (por dispositivo). | Tabla `notifications` o columna `last_seen_at` por usuario. |
| Categoría y tiempo de entrega de la solicitud | `tasks` no tiene esos campos; se usa `subject` y `due_date`. | Columnas nuevas solo si el negocio las necesita. |
| Foto, herramientas y portafolio del asesor | `advisor_profiles` solo tiene materias, bio, tarifa y calificación. | Columnas/bucket adicionales. |
| ~~Archivos de entrega y rondas de corrección~~ | **Resuelto en `0010`**: tabla `deliverables` (versiones, aprobar / pedir cambios) y bucket privado `deliverables`. | — |
| Notificaciones en tiempo real | Se calculan al cargar la página; el chat de la tarea sí usa Realtime. | Suscripción Realtime en el shell. |

## 5. Hallazgo de RLS (**aplicado en `0010`**)

La política `"Advisors can insert own proposals"` (migración 0007) verifica que el asesor sea quien inserta y que no sea dueño de la tarea, **pero no que la tarea esté abierta**. Un asesor podría insertar una propuesta en una tarea asignada llamando a la API REST directamente. La interfaz ya lo impide (server action), pero la defensa debería estar en la base. Migración recomendada para revisión:

```sql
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
```

Se aplicó en `0010_nombres_entregas_pagos_asesores.sql` a petición expresa, junto con otro hueco encontrado al revisarla: la policy de update del estudiante (`0004`) no revisaba el estado **actual** de la tarea, así que un estudiante podía devolver a `open` o `cancelled` una tarea ya pagada y asignada. Ahora solo puede editar o cancelar mientras siga `open`. Ambas se probaron en un Postgres 16 local con las migraciones 0001–0010.

## 6. Verificación

Probado con un servidor simulado de Supabase (mismas reglas de acceso que las políticas) y Playwright: métricas, etapas, comparador, filtros, notificaciones, persistencia de la barra lateral, cajón móvil, sin scroll horizontal en iPhone/iPad, prevención de doble envío, confirmación de entrega, estados vacíos y sin errores de consola o hidratación.

No se pudo probar contra el proyecto real de Supabase: chat en tiempo real, carga de archivos a Storage y envíos de WhatsApp.
