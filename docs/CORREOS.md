# Correos de autenticación (Supabase Auth + Resend)

El SMTP por defecto de Supabase solo entrega a los miembros del equipo del
proyecto y tiene un límite muy bajo. Para que lleguen los correos de
verificación de cuenta, recuperación de contraseña y cambio de correo hay que
configurar un SMTP propio. Usamos Resend.

## 1. Resend

1. Crear cuenta en https://resend.com.
2. **Domains → Add Domain** con el dominio de ProTareas.
3. Copiar los registros DNS que muestra Resend (MX, SPF `TXT send`, DKIM
   `TXT resend._domainkey`) en el proveedor que administra el dominio (por
   ejemplo Vercel → Domains). Agregar también:
   `TXT _dmarc  v=DMARC1; p=none;`
4. Pulsar **Verify** y esperar a que quede *Verified*.
5. **API Keys → Create API Key**, nombre `Supabase`, permiso *Sending access*.
   La clave solo se muestra una vez: pegarla directo en Supabase.

> Sin dominio propio, alternativa temporal: SMTP de Gmail
> (`smtp.gmail.com`, puerto 465, usuario = la cuenta de Gmail, contraseña =
> una *contraseña de aplicación* con verificación en dos pasos activada).

## 2. Supabase → Authentication

| Sección | Valor |
| --- | --- |
| Emails → SMTP Settings | Custom SMTP activado; sender `no-reply@DOMINIO`; nombre `ProTareas`; host `smtp.resend.com`; puerto `465`; usuario `resend`; contraseña = API key |
| Rate Limits | Correos por hora ≈ `30` |
| URL Configuration → Site URL | `https://DOMINIO` (sin `/` final) |
| URL Configuration → Redirect URLs | `https://DOMINIO/auth/callback`, `http://localhost:3000/auth/callback` |
| Sign In / Providers → Email | *Confirm email* activado |

## 3. Plantillas

Solo **después** de desplegar el código que incluye `src/app/auth/confirm`,
porque las plantillas enlazan a `{{ .SiteURL }}/auth/confirm`. Pegar en
Authentication → Emails → Templates:

| Plantilla de Supabase | Archivo | Asunto |
| --- | --- | --- |
| Confirm signup | `supabase/templates/confirmar-registro.html` | Confirma tu cuenta de ProTareas |
| Reset Password | `supabase/templates/recuperar-contrasena.html` | Restablece tu contraseña de ProTareas |
| Change Email Address | `supabase/templates/cambiar-correo.html` | Confirma tu nuevo correo en ProTareas |

`/auth/confirm` verifica el `token_hash` con `verifyOtp`, así que el enlace
funciona aunque se abra en otro navegador o en el celular. `/auth/callback`
sigue atendiendo el flujo PKCE (`?code=`) de las plantillas por defecto.

## 4. Prueba

1. Registrarse con un Gmail personal y confirmar desde el correo.
2. Cerrar sesión y probar **¿Olvidaste tu contraseña?**.
3. Si algo falla: Supabase → Logs → Auth, y en Resend → Emails el estado de
   cada envío.
