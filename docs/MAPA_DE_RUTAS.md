# Mapa de rutas — ProTareas

## Páginas públicas (sin sesión)

| Ruta | Archivo | Tipo | Descripción |
|---|---|---|---|
| `/` | `src/app/page.tsx` | Server Component (dinámica) | Landing: hero, cómo funciona, beneficios, materias, testimonios, sección asesores, FAQ, CTA. Lee sesión para cambiar CTA (si hay sesión, enlaza a `/dashboard`/`/tasks/new`). |
| `/login` | `src/app/(auth)/login/` | Client Component | Login por correo/contraseña (`supabase.auth.signInWithPassword`). Muestra avisos `?aviso=enlace` / `?aviso=confirmado` que envía `/auth/callback`. |
| `/register` | `src/app/(auth)/register/` | Client Component (con `Suspense`) | Alta de cuenta: nombre (en `user_metadata.full_name`), correo, contraseña + confirmación, rol (estudiante/asesor). Acepta `?rol=asesor`. Checkbox obligatorio de Términos/Privacidad. |
| `/forgot-password` | `src/app/(auth)/forgot-password/` | Client Component | Solicita enlace de recuperación (`resetPasswordForEmail`, redirige a `/auth/callback?next=/reset-password`). |
| `/reset-password` | `src/app/(auth)/reset-password/` | Client Component (requiere sesión de recuperación) | Define la nueva contraseña (`updateUser`). |
| `/auth/callback` | `src/app/auth/callback/route.ts` | Route Handler | Intercambia el código PKCE de los enlaces de correo por sesión. Debe estar en *Redirect URLs* de Supabase. |
| `/auth/confirm` | `src/app/auth/confirm/page.tsx` | Server Component | Página intermedia de los enlaces de correo (`token_hash`): pide un clic antes de canjear el enlace, para que los escáneres de correo no lo gasten. Ver `docs/CORREOS.md`. |

Las cuatro páginas de acceso comparten `src/app/(auth)/layout.tsx` (panel editorial + formulario, componentes en `src/components/auth/`).
| `/about` | `src/app/about/page.tsx` | Server Component | "Sobre nosotros", contenido estático. |
| `/terms` | `src/app/terms/page.tsx` | Server Component | Términos de Servicio. |
| `/privacy` | `src/app/privacy/page.tsx` | Server Component | Aviso de Privacidad. |

## Páginas autenticadas (grupo `(app)`, layout con AppShell: barra lateral + barra superior)

Todas requieren sesión (si no, el middleware y cada página redirigen a `/login`).

| Ruta | Archivo | Rol esperado | Descripción |
|---|---|---|---|
| `/dashboard` | `src/app/(app)/dashboard/page.tsx` | estudiante o asesor | Panel por rol. Estudiante: métricas, Mis proyectos con etapas, Propuestas recibidas (comparación), Accesos rápidos, Actividad reciente. Asesor: métricas, Oportunidades con filtros, Mis propuestas por estado, Mis proyectos, Entregas y seguimiento, Perfil profesional. La cuenta admin se redirige a `/admin/payments`. |
| `/tasks` | `src/app/(app)/tasks/page.tsx` | ambos | Estudiante: sus proyectos con filtros (`?filtro=accion|en-curso|completados|canceladas`) y búsqueda `?q=`. Asesor: tablero de oportunidades (solicitudes abiertas) con búsqueda, materia, presupuesto, fecha y orden. |
| `/tasks/new` | `src/app/(app)/tasks/new/page.tsx` + `layout.tsx` | solo estudiante | Publicar solicitud (archivo opcional). El layout redirige a otros roles a `/dashboard`. Presupuesto mínimo $50, fecha a partir de mañana, formatos ampliados (`src/lib/tasks.ts`). Dispara notificación de WhatsApp al crear. |
| `/robots.txt`, `/sitemap.xml` | `src/app/robots.ts`, `src/app/sitemap.ts` | público | SEO: solo páginas públicas. |
| rutas inexistentes | `src/app/not-found.tsx` | público | 404 en español. El middleware solo manda al login las rutas privadas (`/dashboard`, `/tasks`, `/messages`, `/profile`, `/settings`, `/admin`, `/reset-password`). |
| `/tasks/[id]` | `src/app/(app)/tasks/[id]/page.tsx` | ambos (según participación) | Espacio de trabajo: descripción, archivo, propuestas (`#propuestas`, `#propuesta-<id>`), formulario de propuesta (server action `submitProposal`, solo si la tarea está abierta), entregas (`#entregas`: el asesor sube versiones, el estudiante aprueba o pide cambios; server actions `submitDeliverable` / `reviewDeliverable`), reseña y chat (`#mensajes`, con nombres cortos). |
| `/tasks/accepted` | `src/app/(app)/tasks/accepted/page.tsx` | asesor | Proyectos del asesor con `?estado=activos|entregados|todos` y `?orden=limite|recientes`, más seguimiento de entregas. |
| `/messages` | `src/app/(app)/messages/page.tsx` | ambos | **Nueva.** Bandeja: último mensaje por proyecto en el que participas (respeta RLS de `messages`). |
| `/settings` | `src/app/(app)/settings/page.tsx` | ambos | **Nueva.** Nombre visible (`user_metadata.full_name`), correo y rol (solo lectura), accesos a perfil y WhatsApp. Estudiantes: avisos de propuestas. Todos: descargar datos y eliminar cuenta (`settings/actions.ts` → `deleteAccount`, bloqueada si hay pagos o proyectos). |
| `/profile` | `src/app/(app)/profile/page.tsx` | asesor | Perfil de asesor (materias, bio, tarifa) + formulario de avisos por WhatsApp (`#whatsapp`). |
| `/admin/payments` | `src/app/(app)/admin/payments/page.tsx` | **solo** `ADMIN_EMAIL` | Panel de dinero con pestañas (`?tab=revisar|recibidos|asesores|devoluciones`): comprobantes por revisar, pagos recibidos con devolución, lo que se debe a cada asesor (registrar pago) y devoluciones. El middleware fuerza a la cuenta admin a vivir únicamente en esta ruta. |

## API Routes

| Ruta | Método | Archivo | Autenticación | Propósito |
|---|---|---|---|---|
| `/api/payments/submit-proof` | POST | `src/app/api/payments/[id]/review/route.ts` *(sic, ver nota)* | Sesión + dueño de la tarea | El estudiante registra que subió comprobante de pago; valida ownership, estado de la tarea y antigüedad de la propuesta. |
| `/api/payments/[id]/refund` | POST | `src/app/api/payments/[id]/refund/route.ts` | Sesión + `isAdminEmail` | Devuelve un pago `approved`: Mercado Pago vía su API de reembolsos; transferencia solo se registra. Marca `refunded` y cancela la tarea si seguía `assigned`. |
| `/api/account/export` | GET | `src/app/api/account/export/route.ts` | Sesión | Descarga JSON con los datos propios (cuenta, perfil, solicitudes, propuestas, pagos, mensajes) leídos con el cliente del usuario (RLS). |
| `/api/admin/payouts` | POST | `src/app/api/admin/payouts/route.ts` | Sesión + `isAdminEmail` | Registra el pago al asesor (`payout_amount/at/note`) de un cobro aprobado de un proyecto `completed`; una sola vez y nunca mayor a lo cobrado. |
| `/api/payments/[id]/review` | POST | `src/app/api/payments/[id]/review/route.ts` | Sesión + `isAdminEmail` | Admin aprueba/rechaza un comprobante. Al aprobar: marca pago `approved`, propuesta `accepted`, tarea `assigned`, y rechaza automáticamente las demás propuestas pendientes de esa tarea. |
| `/api/tasks/[id]/notify` | POST | `src/app/api/tasks/[id]/notify/route.ts` | Sesión + dueño de la tarea | Dispara notificaciones de WhatsApp a asesores suscritos + admin. Rate-limit 5/hora por estudiante, idempotente por tarea, solo tareas de menos de 15 min. |

*Nota de precisión: `submit-proof` vive en `src/app/api/payments/submit-proof/route.ts`, no en la misma carpeta que `review` — se listó junto por tema, no por ubicación de archivo. Corregido aquí para que quede explícito.*

## Rutas que NO existen todavía (mencionadas en el pedido de "ProTareas 2.0")

`/servicios`, `/asesores` (como página pública de directorio/marketing), `/contacto`, páginas de especialidad por servicio (investigación académica, análisis estadístico, ingeniería y diseño) — **ninguna de estas existe hoy**. Ver `PLAN_PROTAREAS_2.md` para la discusión de contenido real vs. inventado antes de crearlas.

## Rutas de utilidad SEO que faltan

No existe `sitemap.ts` ni `robots.ts` (ni estáticos ni dinámicos) en `src/app/`. No hay `opengraph-image` dedicada (se reutiliza `/logo.png` como imagen OG). Ver auditoría para detalle.

## Server actions de propuestas (`src/app/(app)/tasks/[id]/actions.ts`)

- `submitProposal`: perfil mínimo, solicitud abierta y no vencida; luego aviso por WhatsApp al estudiante (si está configurado).
- `editProposal` / `withdrawProposal`: solo el asesor dueño, propuesta `pending`, sin pagos en curso (retirar: sin ningún pago). La RLS `0012` repite las reglas.
