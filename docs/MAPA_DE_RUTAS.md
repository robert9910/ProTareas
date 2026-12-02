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

Las cuatro páginas de acceso comparten `src/app/(auth)/layout.tsx` (panel editorial + formulario, componentes en `src/components/auth/`).
| `/about` | `src/app/about/page.tsx` | Server Component | "Sobre nosotros", contenido estático. |
| `/terms` | `src/app/terms/page.tsx` | Server Component | Términos de Servicio. |
| `/privacy` | `src/app/privacy/page.tsx` | Server Component | Aviso de Privacidad. |

## Páginas autenticadas (grupo `(app)`, layout con NavBar)

Todas requieren sesión (si no, el middleware y cada página redirigen a `/login`).

| Ruta | Archivo | Rol esperado | Descripción |
|---|---|---|---|
| `/dashboard` | `src/app/(app)/dashboard/page.tsx` | estudiante o asesor | Panel de bienvenida con accesos directos; si es asesor y no tiene WhatsApp registrado, muestra recordatorio. Si es estudiante, muestra testimonios. |
| `/tasks` | `src/app/(app)/tasks/page.tsx` | ambos | Estudiante ve sus propias tareas; asesor ve tareas abiertas de todos. |
| `/tasks/new` | `src/app/(app)/tasks/new/page.tsx` | estudiante | Formulario para publicar tarea (con archivo adjunto opcional). Dispara notificación de WhatsApp al crear. |
| `/tasks/[id]` | `src/app/(app)/tasks/[id]/page.tsx` | ambos (según participación) | Detalle de tarea: descripción, archivo, propuestas (si eres dueño), formulario de propuesta (si eres asesor sin propuesta aún), chat, botón de completar, reseña. |
| `/tasks/accepted` | `src/app/(app)/tasks/accepted/page.tsx` | asesor | Tareas que el asesor tiene asignadas, pendientes o ya entregadas. |
| `/profile` | `src/app/(app)/profile/page.tsx` | asesor | Perfil de asesor (materias, bio, tarifa) + formulario de avisos por WhatsApp. |
| `/admin/payments` | `src/app/(app)/admin/payments/page.tsx` | **solo** `ADMIN_EMAIL` | Cola de comprobantes `pending_review`, aprobar/rechazar. El middleware fuerza a la cuenta admin a vivir únicamente en esta ruta. |

## API Routes

| Ruta | Método | Archivo | Autenticación | Propósito |
|---|---|---|---|---|
| `/api/payments/submit-proof` | POST | `src/app/api/payments/[id]/review/route.ts` *(sic, ver nota)* | Sesión + dueño de la tarea | El estudiante registra que subió comprobante de pago; valida ownership, estado de la tarea y antigüedad de la propuesta. |
| `/api/payments/[id]/review` | POST | `src/app/api/payments/[id]/review/route.ts` | Sesión + `isAdminEmail` | Admin aprueba/rechaza un comprobante. Al aprobar: marca pago `approved`, propuesta `accepted`, tarea `assigned`, y rechaza automáticamente las demás propuestas pendientes de esa tarea. |
| `/api/tasks/[id]/notify` | POST | `src/app/api/tasks/[id]/notify/route.ts` | Sesión + dueño de la tarea | Dispara notificaciones de WhatsApp a asesores suscritos + admin. Rate-limit 5/hora por estudiante, idempotente por tarea, solo tareas de menos de 15 min. |

*Nota de precisión: `submit-proof` vive en `src/app/api/payments/submit-proof/route.ts`, no en la misma carpeta que `review` — se listó junto por tema, no por ubicación de archivo. Corregido aquí para que quede explícito.*

## Rutas que NO existen todavía (mencionadas en el pedido de "ProTareas 2.0")

`/servicios`, `/asesores` (como página pública de directorio/marketing), `/contacto`, páginas de especialidad por servicio (investigación académica, análisis estadístico, ingeniería y diseño) — **ninguna de estas existe hoy**. Ver `PLAN_PROTAREAS_2.md` para la discusión de contenido real vs. inventado antes de crearlas.

## Rutas de utilidad SEO que faltan

No existe `sitemap.ts` ni `robots.ts` (ni estáticos ni dinámicos) en `src/app/`. No hay `opengraph-image` dedicada (se reutiliza `/logo.png` como imagen OG). Ver auditoría para detalle.
