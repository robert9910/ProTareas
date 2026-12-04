App web para conectar asesores académicos con estudiantes. Next.js (App Router) + Supabase.

## Setup

1. Copia `.env.example` a `.env.local` y completa las variables:

   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=

   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

   - `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Project Settings → API en Supabase.
   - `SUPABASE_SERVICE_ROLE_KEY`: misma pantalla, sección "service_role secret". **Nunca la expongas al cliente ni la subas a git** — solo la usan las rutas de servidor (revisión de pagos y Mercado Pago).
   - `NEXT_PUBLIC_SITE_URL`: la URL pública donde corre la app. En local es `http://localhost:3000`.

2. Aplica el esquema de base de datos en el SQL Editor de Supabase, en orden:

   ```
   supabase/migrations/0001_init.sql
   supabase/migrations/0002_task_files_storage.sql
   supabase/migrations/0003_messaging_and_completion.sql
   supabase/migrations/0004_payments.sql
   supabase/migrations/0005_reviews.sql
   supabase/migrations/0006_manual_payments.sql
   supabase/migrations/0007_security_hardening.sql
   supabase/migrations/0008_whatsapp_notifications.sql
   supabase/migrations/0009_mercado_pago.sql
   supabase/migrations/0010_nombres_entregas_pagos_asesores.sql
   supabase/migrations/0011_solicitudes_validas.sql
   supabase/migrations/0012_propuestas_y_avisos.sql
   ```

3. Instala dependencias y levanta el servidor:

   ```bash
   npm install
   npm run dev
   ```

   Abre [http://localhost:3000](http://localhost:3000).

## Correos de verificación y recuperación

Los envía Supabase Auth y requieren un SMTP propio (el de Supabase solo entrega al equipo del proyecto). Pasos, plantillas en español (`supabase/templates/`) y solución de problemas en [`docs/CORREOS.md`](docs/CORREOS.md).

## Cómo funciona el pago

Al aceptar una propuesta, el estudiante elige cómo pagar:

1. **Mercado Pago (Checkout Pro)**: tarjeta, saldo de Mercado Pago o los medios que tenga tu cuenta (p. ej. efectivo en tiendas). Se confirma solo, sin revisión manual.
2. **Transferencia con comprobante**: el estudiante deposita a la cuenta del negocio y sube la foto del comprobante; queda en `pending_review` hasta que el administrador (`ADMIN_EMAIL`, ver `src/lib/admin.ts`) lo aprueba o rechaza en `/admin/payments`.

En los dos casos, al confirmarse el pago la propuesta pasa a `accepted`, la tarea a `assigned` y las demás propuestas pendientes se rechazan. Eso lo hace la función `accept_paid_proposal` (migración `0009`) en una sola transacción, así dos pagos simultáneos nunca asignan la misma tarea dos veces.

Estados de `payments.status`: `pending_review` (comprobante en revisión), `processing` (Mercado Pago aún no acredita: OXXO, SPEI, revisión antifraude), `approved`, `rejected`, `refunded` (devuelto automáticamente: la solicitud ya se había asignado a otra propuesta, el monto no coincidía o pagó dos veces).

Los datos de la cuenta para depositar están en `src/components/ProposalActions.tsx` (`BANK_ACCOUNT` / `BANK_HOLDER`).

## Reglas de las solicitudes (`src/lib/tasks.ts` + migración `0011`)

- Solo las cuentas de estudiante publican (`/tasks/new` redirige a los asesores; la RLS también lo exige).
- Presupuesto opcional, pero si se indica debe ser de al menos $50 (`MIN_BUDGET`). La fecha límite, si se indica, debe ser a partir de mañana.
- Una solicitud abierta **vence** al terminar el día de su fecha límite (hora del centro de México): deja de aparecer en Oportunidades y no admite propuestas (también en la RLS). El estudiante la ve como "Vencida" y puede cancelarla.
- Archivos: PDF, Office, imágenes, ZIP, SPSS, R, Python, AutoCAD, SolidWorks, etc., hasta 50 MB. Los formatos sin tipo estándar se suben como `application/octet-stream`.

## Entregas y cierre del proyecto

1. El asesor aceptado sube la entrega en el detalle del proyecto (sección **Entregas**): hasta 5 archivos de 50 MB y un mensaje. Los archivos van al bucket privado `deliverables` y la fila la registra el servidor (`src/app/(app)/tasks/[id]/deliverables.ts`).
2. El estudiante descarga los archivos (enlaces firmados de 1 hora) y **aprueba** o **pide cambios** con un comentario.
3. Si pide cambios, el asesor sube una nueva versión (v2, v3…). Al aprobar, la tarea pasa a `completed` y el estudiante puede calificar al asesor.

El asesor ya no puede marcar la tarea como terminada por su cuenta: la cierra el estudiante al aprobar.

## Panel de dinero (admin)

`/admin/payments` tiene cuatro pestañas:

- **Por revisar**: comprobantes de transferencia (aprobar / rechazar).
- **Pagos recibidos**: todos los cobros aprobados (Mercado Pago y transferencia) con botón **Devolver**. En Mercado Pago la devolución se hace por su API; en transferencia el admin devuelve el dinero por fuera y la app solo lo registra. Si el proyecto seguía en curso, se cancela.
- **Pagos a asesores**: lo que se le debe a cada asesor (cobros aprobados de proyectos ya cerrados) y el botón **Marcar como pagado** para registrar el monto y una nota (p. ej. folio SPEI). El asesor ve "Te pagamos $X" en su dashboard.
- **Devoluciones**: historial de pagos devueltos.

La app no transfiere dinero a los asesores: solo lleva el control de lo que ya les pagaste por fuera.

### Configurar Mercado Pago

Si `MERCADOPAGO_ACCESS_TOKEN` no está definido, el botón de Mercado Pago no aparece y solo queda la transferencia.

1. Entra a [mercadopago.com.mx/developers/panel](https://www.mercadopago.com.mx/developers/panel) → **Crear aplicación** (tipo *Pagos en línea* → *Checkout Pro*).
2. En **Credenciales de producción** copia el **Access Token** (empieza con `APP_USR-`) y ponlo en Vercel como `MERCADOPAGO_ACCESS_TOKEN` (Production). Para probar, usa las **credenciales de prueba** en Preview/local.
3. En **Webhooks → Configurar notificaciones**: URL `https://TU-DOMINIO/api/payments/mercadopago/webhook`, evento **Pagos**. Guarda y copia la **clave secreta** a `MERCADOPAGO_WEBHOOK_SECRET`.
4. `NEXT_PUBLIC_SITE_URL` debe ser tu dominio público con `https://` (sin `/` al final). Con `http://localhost` el pago funciona, pero Mercado Pago no regresa solo al sitio ni manda avisos; al volver con el botón del checkout la app consulta el pago y lo confirma igual.
5. Aplica la migración `0009_mercado_pago.sql` y vuelve a desplegar.

Errores comunes (los que hicieron fallar el intento anterior):

- **"Una de las partes con la que intentas hacer el pago es de prueba"**: mezclaste credenciales de prueba con una cuenta real. Con credenciales de prueba hay que pagar con un **usuario comprador de prueba** (Panel → Cuentas de prueba) y tarjetas de prueba; con credenciales de producción, con una cuenta real distinta a la del vendedor.
- **No puedes pagarte a ti mismo**: la cuenta de Mercado Pago con la que pagas no puede ser la dueña del Access Token.
- **El pago se aprobó pero la propuesta no**: antes dependía 100 % del webhook. Ahora la página de regreso también confirma el pago; si aun así no se refleja, revisa en Vercel los logs con `[mercadopago]`.
- **Error al crear la preferencia** (`invalid back_urls` / `notification_url`): `NEXT_PUBLIC_SITE_URL` vacío o mal escrito.

## Notificaciones por WhatsApp

Cada vez que un estudiante publica una tarea, la app manda un WhatsApp a todos los asesores que registraron su número en **Mi perfil → Avisos por WhatsApp** y a los números de `ADMIN_WHATSAPP_PHONES` (el tuyo). La lógica está en `src/app/api/tasks/[id]/notify/route.ts`; los números de los asesores se guardan en `notification_settings`, que nadie más puede leer (los estudiantes nunca los ven).

Protecciones: cada tarea se notifica una sola vez, solo si se creó hace menos de 15 minutos, y un estudiante puede disparar como máximo 5 avisos por hora.

Se usa la API oficial de WhatsApp Business (Cloud API de Meta). WhatsApp no deja mandar mensajes libres a quien no te ha escrito, así que el aviso va con una **plantilla** aprobada. Configuración, una sola vez:

1. En [developers.facebook.com](https://developers.facebook.com) crea una app tipo *Business* y agrégale el producto **WhatsApp**. Registra un número de teléfono para el negocio (debe ser un número que **no** tenga WhatsApp activo en un celular; puede ser una línea nueva o un número fijo).
2. En **WhatsApp Manager → Plantillas de mensajes**, crea una plantilla:
   - Nombre: `nueva_tarea` · Categoría: **Utilidad** · Idioma: **Español (MEX)**
   - Cuerpo:
     ```
     📚 Nueva tarea en ProTareas
     Materia: {{1}}
     Presupuesto: {{2}}
     Fecha límite: {{3}}
     Revísala y envía tu propuesta: {{4}}
     ```
   Espera a que Meta la apruebe (normalmente minutos).
3. En **Configuración del negocio → Usuarios del sistema**, crea un usuario del sistema con permiso sobre la app y la cuenta de WhatsApp y genera un **token permanente** con los permisos `whatsapp_business_messaging` y `whatsapp_business_management`.
4. Agrega en Vercel (Settings → Environment Variables) y en `.env.local`:
   - `WHATSAPP_TOKEN`: el token permanente.
   - `WHATSAPP_PHONE_NUMBER_ID`: el *Phone number ID* (no el número) que aparece en WhatsApp → API Setup.
   - `WHATSAPP_TEMPLATE_NAME`: `nueva_tarea`. `WHATSAPP_TEMPLATE_LANG`: `es_MX`.
   - `ADMIN_WHATSAPP_PHONES`: tu número con lada, ej. `526462587803`. Puedes poner varios separados por coma.

Si faltan esas variables, las tareas se publican normal y solo se registra un aviso en los logs. Meta cobra cada mensaje de plantilla de *utilidad* enviado (en México son centavos de dólar por mensaje); revisa los precios vigentes en la documentación de WhatsApp Business.

### Aviso al estudiante cuando recibe una propuesta (opcional)

Crea una segunda plantilla de categoría *Utilidad*, por ejemplo `nueva_propuesta`, con 3 parámetros:

```
Recibiste una propuesta en ProTareas para "{{1}}" por ${{2}} MXN.
Revísala aquí: {{3}}
```

Cuando Meta la apruebe, agrega `WHATSAPP_PROPOSAL_TEMPLATE_NAME=nueva_propuesta`. Sin esa variable no se envía nada. El estudiante activa o desactiva el aviso en **Configuración → Avisos** (`notification_settings.notify_proposals`).

## Comisión (`src/lib/fees.ts`)

ProTareas cobra **10 %** sobre el precio de cada propuesta. El estudiante paga el precio completo; al asesor se le transfiere el 90 % cuando el estudiante aprueba la entrega. El formulario de propuesta, la tarjeta "Tu propuesta", el panel del asesor y el panel de dinero (total por asesor y monto sugerido del pago) usan `advisorNet()`. Para cambiar el porcentaje edita `COMMISSION_RATE` y `COMMISSION_LABEL` y los textos de la portada y los Términos.

## Propuestas y cuentas (migración `0012`)

- El asesor necesita al menos una materia y una descripción de 30 caracteres en su perfil para proponer (server action + RLS).
- Puede **editar** precio y mensaje o **retirar** su propuesta mientras siga pendiente y no haya un pago en curso. La RLS solo deja actualizar `price`, `message` y `status`.
- En **Configuración** cada usuario puede descargar sus datos (`/api/account/export`, JSON con su propia información vía RLS) y eliminar su cuenta. La eliminación se bloquea si hay pagos o proyectos asignados/terminados; en ese caso se pide escribir al correo de contacto.

## Seguridad

- Las reglas de acceso a la base de datos (RLS) son la barrera real: la app habla directo con Supabase desde el navegador con la clave pública (anon key), así que cualquier permiso que falte ahí es explotable saltándose la UI. `0007_security_hardening.sql` cerró varios huecos (un asesor podía auto-aprobarse su propia propuesta sin pago, proponerse a su propia tarea, un estudiante podía borrar una tarea ya pagada). Si agregas una tabla o política nueva, pregúntate siempre "¿qué puede hacer alguien llamando esto directo desde la consola del navegador?", no solo "qué permite la UI".
- `SUPABASE_SERVICE_ROLE_KEY` ignora RLS por completo — solo se usa en código de servidor (`src/lib/supabase/admin.ts`) para el webhook/revisión de pagos. Nunca debe tener el prefijo `NEXT_PUBLIC_` ni llegar al cliente.
- Los buckets de Storage (`task-files`, `payment-proofs`) tienen límite de tamaño y tipo de archivo configurado en `0007_security_hardening.sql`. Si agregas otro bucket, configúrale límites ahí también.
- Headers de seguridad (CSP, `X-Frame-Options`, etc.) están en `next.config.ts`. El `script-src` incluye `'unsafe-inline'` porque Next.js App Router necesita ejecutar scripts inline para hidratar — las demás directivas (`connect-src`, `img-src`, `frame-ancestors`, `object-src`, `form-action`) sí están restringidas a este dominio y Supabase, así que aunque se inyectara un script no podría exfiltrar datos a otro origen ni la página podría incrustarse en un iframe ajeno.
- En el dashboard de Supabase (Authentication → Policies/Providers), revisa manualmente: longitud mínima de contraseña (la app ya pide 8, pero el proyecto de Supabase puede tener su propio mínimo más bajo) y "leaked password protection" si tu plan lo incluye — esto no se puede configurar desde una migración.

## Checklist antes de lanzar a producción

- [ ] Revisa `/terms` y `/privacy` con un abogado y completa los datos marcados como `[...]` (fecha, correo de contacto, política de cancelaciones/reembolsos).
- [ ] Decide y documenta tu política de reembolsos — hoy la app no tiene un flujo de cancelación/reembolso una vez que se acepta y paga una propuesta.
- [ ] Consigue un dominio propio y conéctalo en Vercel (Settings → Domains), para que `NEXT_PUBLIC_SITE_URL` no dependa de una URL de preview que cambia.
- [ ] Confirma que `ADMIN_EMAIL` en `src/lib/admin.ts` es la cuenta correcta antes de lanzar — es quien aprueba pagos.
- [ ] Revisa la configuración de contraseñas en Supabase Auth (ver sección "Seguridad" arriba).

## Estructura

- `src/app` — rutas (App Router): `/`, `/login`, `/register`, `/dashboard`, `/tasks`, `/profile`, `/admin/payments`.
- `src/app/api/payments` — rutas de servidor: `submit-proof` (estudiante sube comprobante), `[id]/review` (admin aprueba/rechaza) y `mercadopago/{checkout,webhook,return}`.
- `src/lib/mercadopago.ts` / `src/lib/payments.ts` — cliente REST de Mercado Pago y sincronización de pagos.
- `src/lib/supabase` — clientes de Supabase (browser, server, proxy, admin/service-role).
- `src/lib/admin.ts` — correo de la cuenta administradora que revisa pagos.
- `supabase/migrations` — esquema SQL versionado.
