# Arquitectura actual — ProTareas

Fecha del snapshot: 2 de diciembre de 2026. Commit base: `f47b603` (rama `claude/advisor-student-app-aue1nb`, HEAD de GitHub en este momento).

## Stack

| Capa | Tecnología | Versión |
|---|---|---|
| Framework | Next.js (App Router) | 16.4.6 |
| Lenguaje | TypeScript | ^5 |
| UI | React | 19.2.4 |
| Estilos | Tailwind CSS (vía `@theme inline`) | ^4 |
| Iconos | lucide-react | ^1.23.0 |
| Backend / DB | Supabase (Postgres + Auth + Storage + Realtime) | `@supabase/ssr` ^0.12.0, `@supabase/supabase-js` ^2.110.0 |
| Hosting | Vercel (deploy automático desde GitHub, sin `vercel.json`, configuración por defecto) | — |
| Notificaciones | WhatsApp Cloud API (Meta), vía `fetch` directo a `graph.facebook.com` | API v23.0 (configurable) |
| Pagos | Ninguna pasarela. Transferencia/depósito manual + comprobante + verificación humana. | — |

No hay ORM: todas las consultas usan el cliente JS de Supabase (`.from(tabla).select/insert/update/delete`), tanto desde componentes de servidor como desde componentes de cliente (con la anon key) y desde rutas de API (con la service role key cuando se necesita bypass de RLS).

No hay gestor de estado global (Redux, Zustand, etc.) ni librería de formularios (React Hook Form, Zod, etc.): los formularios son `useState` + validación manual.

No hay librería de animación (GSAP, Framer Motion/Motion) instalada.

No hay suite de pruebas automatizadas (no hay Jest, Vitest, Playwright como dependencia, ni archivos `*.test.*`/`*.spec.*`).

## Convención importante de este proyecto: Next.js "no estándar"

`AGENTS.md` advierte explícitamente: *"This is NOT the Next.js you know"*. En la práctica esto ya mordió al proyecto una vez: el middleware no se llama `middleware.ts` sino **`src/proxy.ts`**, y la función exportada se llama `proxy`, no `middleware`. Cualquier cambio en la versión de Next.js o en convenciones de archivos debe verificarse contra `node_modules/next/dist/docs/` antes de asumir comportamiento "estándar" de Next.

## Capas de autorización (de afuera hacia adentro)

1. **`src/proxy.ts`** (middleware/edge): llama a `updateSession()` en `src/lib/supabase/middleware.ts`. Decide, por ruta:
   - Si no hay sesión y la ruta no es pública/auth/API → redirige a `/login`.
   - Si hay sesión y la ruta es `/login` o `/register` → redirige a `/dashboard`.
   - Si el usuario autenticado es el correo admin (`isAdminEmail`, ver `src/lib/admin.ts`) y la ruta no es `/admin/payments` ni `/api/*` → lo redirige a `/admin/payments` (la cuenta admin no puede usar el resto de la app).
2. **Componentes de servidor**: cada página bajo `(app)` vuelve a comprobar `supabase.auth.getUser()` y redirige a `/login` si no hay usuario — defensa en profundidad, no confían solo en el middleware.
3. **Row Level Security (RLS) en Postgres**: es la barrera real de datos. El cliente habla directo con Supabase usando la *anon key* (pública), así que cualquier política de RLS faltante es explotable saltándose la UI por completo (esto ya se demostró real: ver hallazgo histórico en `0007_security_hardening.sql`, donde un asesor podía auto-aprobarse su propia propuesta).
4. **Service role key** (`SUPABASE_SERVICE_ROLE_KEY`, vía `src/lib/supabase/admin.ts`): ignora RLS. Solo se usa en código de servidor de confianza (rutas de pagos y de notificaciones), nunca se envía al cliente.

## Server Components vs Client Components

- **Casi todas las páginas son Server Components** (`async function Page()`, usan `createClient()` de `src/lib/supabase/server.ts`, leen cookies de sesión y hacen queries directo en el render). Esto incluye: dashboard, perfil, tareas, detalle de tarea, admin/payments, about, home (desde el último patch, ahora es dinámica porque lee `auth.getUser()`).
- **Componentes de cliente** (`"use client"`) son los interactivos: `LoginPage`, `RegisterPage` (formularios), `NewTaskPage`, `ProposalForm`, `ProposalActions`, `DeliverableUpload`, `DeliverableReview`, `ReviewForm`, `AdvisorProfileForm`, `WhatsAppSettingsForm`, `MessageThread` (usa Supabase Realtime, necesita estar en cliente), `PaymentReviewActions`, `LogoutButton`, `Testimonials` (carrusel con scroll manual).
- No hay uso de Server Actions (`"use server"`) en ningún punto del código: toda escritura desde cliente pasa por `supabase.from(...).insert/update` directo (protegido por RLS) o por `fetch()` a una API Route.

## Integraciones externas

1. **Supabase** (Auth, Postgres, Storage, Realtime) — es la base de datos y el proveedor de autenticación completo.
2. **WhatsApp Business Cloud API (Meta)** — notificaciones salientes únicamente (no hay webhook entrante de WhatsApp). Requiere `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME/LANG`, `ADMIN_WHATSAPP_PHONES`. Si faltan, la función se desactiva sola sin romper nada (`isWhatsAppConfigured()`).
3. **Vercel** — hosting y CI/CD por push a GitHub. No hay `vercel.json`; todo es configuración por defecto del dashboard (dominio, variables de entorno, etc.).

Mercado Pago (Checkout Pro) se eliminó en `cf85dab` y se reintegró en la migración `0009` sin SDK (API REST en `src/lib/mercadopago.ts`), conviviendo con el pago manual por transferencia. Ver README → "Cómo funciona el pago".

## Diseño / sistema visual actual

Tokens de color definidos en `src/app/globals.css` vía `@theme inline` (Tailwind v4): `--color-brand`, `--color-brand-dark`, `--color-ink`, `--color-surface`, `--color-surface-alt`, y 4 colores de estado (`open`, `pending`, `completed`, `rejected`). Tipografía: Geist (Google Font vía `next/font`). No hay tokens de espaciado/radios/sombras/breakpoints propios — se usa la escala por defecto de Tailwind directamente en las clases. Recetas de botones y tarjetas reutilizables en `src/lib/ui.ts` (`btnPrimary`, `btnSecondary`, `btnDanger`, `btnSuccess`, `inputClass`, `card`).
