# Correos de autenticación (verificación de cuenta y recuperar contraseña)

Los correos los envía **Supabase Auth**, no la app. La app solo pide el envío
(`signUp`, `resetPasswordForEmail`, `resend`) y recibe el enlace en
`/auth/confirm` → `/auth/callback`.

## Por qué no llegaban

El servicio de correo incluido en Supabase es solo para pruebas: **únicamente
entrega a correos de miembros del equipo del proyecto** y solo unos pocos por
hora. A cualquier estudiante o asesor real no le llega nada. Hay que conectar un
proveedor SMTP propio.

## 1. Proveedor de correo (Resend)

Resend tiene plan gratuito (3,000 correos/mes, 100 por día) y es el más simple.

1. Crea una cuenta en https://resend.com.
2. **Domains → Add Domain**: escribe tu dominio (ej. `protareas.com`). Si
   puedes, usa un subdominio para correos, ej. `mail.protareas.com`.
3. Resend te muestra registros DNS (MX, TXT de SPF y TXT de DKIM). Cópialos
   en el panel donde compraste el dominio (o en Vercel → Domains → DNS si el
   dominio está en Vercel). Agrega también un registro DMARC (mejora la entrega):
   `TXT  _dmarc  v=DMARC1; p=none;`
4. Espera a que el dominio diga **Verified** (minutos a unas horas).
5. **API Keys → Create API Key** con permiso *Sending access*. Cópiala: es la
   contraseña SMTP. No la pegues en chats ni en el código.

> **Sin dominio propio:** Resend solo deja enviarte correos a ti mismo. La
> alternativa temporal es Gmail: activa la verificación en dos pasos, crea una
> *contraseña de aplicación* y usa `smtp.gmail.com`, puerto `465`, usuario tu
> Gmail. Tiene límite diario y es más fácil que caiga en spam; úsalo solo
> mientras consigues dominio.

## 2. Conectar el SMTP en Supabase

Supabase → tu proyecto → **Authentication → Emails → SMTP Settings**
(en algunos paneles: *Project Settings → Authentication → SMTP Settings*).

| Campo | Valor (Resend) |
|---|---|
| Enable custom SMTP | Activado |
| Sender email | `no-reply@tudominio.com` (del dominio verificado) |
| Sender name | `ProTareas` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | La API Key de Resend |

Guarda.

## 3. Límite de envío

**Authentication → Rate Limits → Rate limit for sending emails**: súbelo
(ej. `30` por hora). Con el SMTP por defecto no se puede cambiar.

## 4. URLs del sitio

**Authentication → URL Configuration**:

- **Site URL**: `https://tudominio.com` (sin `/` al final). Las plantillas
  usan este valor para armar los enlaces: si está mal, los enlaces llevan al
  sitio equivocado.
- **Redirect URLs**: agrega
  - `https://tudominio.com/auth/callback`
  - `http://localhost:3000/auth/callback` (desarrollo)

## 5. Plantillas en español

**Authentication → Emails → Templates**. Para cada una, pega el asunto y el
HTML completo del archivo:

| Plantilla en Supabase | Asunto | Archivo |
|---|---|---|
| Confirm signup | `Confirma tu cuenta de ProTareas` | `supabase/templates/confirmar-registro.html` |
| Reset password | `Restablece tu contraseña de ProTareas` | `supabase/templates/recuperar-contrasena.html` |
| Change email address | `Confirma tu nuevo correo en ProTareas` | `supabase/templates/cambiar-correo.html` |

Por qué estas plantillas y no las de fábrica:

- Usan `{{ .TokenHash }}` en lugar del enlace PKCE de fábrica. El de fábrica
  **falla si el correo se abre en otro dispositivo o navegador** (ej. se registró
  en la laptop y abre el correo en el celular).
- Llevan a `/auth/confirm`, que pide un clic antes de canjear el enlace. Muchos
  correos (Outlook, antivirus corporativos) abren los enlaces solos para
  revisarlos y "gastaban" el enlace de un solo uso: la persona veía "enlace
  expirado".

## 6. Confirmación de correo activada

**Authentication → Sign In / Providers → Email**: **Confirm email** activado.
Si está apagado, las cuentas se crean sin verificar y nunca se manda el correo.

## 7. Probar

1. Regístrate con un correo que no sea del equipo (ej. un Gmail personal).
2. Debe llegar "Confirma tu cuenta de ProTareas" (revisa spam la primera vez).
3. Clic en el botón → página "Activa tu cuenta" → **Confirmar mi cuenta** → entra
   al dashboard.
4. Cierra sesión → **¿Olvidaste tu contraseña?** → llega el correo → crear
   contraseña nueva.
5. Si no llega, en la pantalla de registro (o al intentar entrar sin confirmar)
   aparece **¿No te llegó? Reenviar correo**.

## Si algo falla

Supabase → **Logs → Auth** (o *Authentication → Logs*), justo después de probar:

| Mensaje | Causa |
|---|---|
| `Email address not authorized` | Sigue activo el SMTP por defecto: revisa el paso 2. |
| `Error sending confirmation email` / `535 authentication failed` | Usuario o contraseña SMTP incorrectos (en Resend el usuario es literalmente `resend`). |
| `domain is not verified` / `550` | El dominio del *Sender email* no está verificado en Resend. |
| `email rate limit exceeded` | Paso 3, o espera una hora. |
| Llega pero el enlace dice "expiró" | Enlace viejo o ya usado: pide uno nuevo. Si pasa siempre, revisa la Site URL (paso 4) y que las plantillas sean las de este repo. |
| Llega a spam | Falta DKIM/SPF/DMARC verificados (paso 1.3). Mejora en días con el uso. |
