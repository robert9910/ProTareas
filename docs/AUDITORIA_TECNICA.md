# Auditoría técnica — ProTareas

Snapshot: commit `f47b603`, rama `claude/advisor-student-app-aue1nb` (HEAD real en GitHub al momento de esta auditoría). Metodología: lectura íntegra de `src/`, las 8 migraciones de Supabase, configuración de Next/Vercel/ESLint, y verificación activa (`npm run build`, `npm run lint`, pruebas en navegador con Playwright) antes de afirmar que algo funciona. Donde no pude verificar algo en vivo (por ejemplo, el panel de Vercel o Supabase Auth, a los que este entorno no tiene acceso de red), se indica explícitamente como "no verificado" en vez de darlo por hecho.

Clasificación: **CRÍTICO** (compromete datos/seguridad/funcionamiento) · **ALTO** (afecta funcionalidad importante) · **MEDIO** (experiencia/mantenimiento/rendimiento) · **BAJO** (mejora deseable).

---

## 1. Framework y dependencias

- Next.js **16.4.6**, React 19.2.4, TypeScript ^5, Tailwind v4. `npm audit` en `dependencies` (producción): **0 vulnerabilidades** (verificado ahora mismo). Antes de la auditoría de hoy estaba en 16.2.10 con 18 vulnerabilidades reportadas, varias críticas/altas (RCE en Image Optimization y en `next/og`, SSRF en rewrites, envenenamiento de caché) — ya corregido.
- **[MEDIO]** No hay rango semver en `package.json` para `next` (fijado exacto a `16.4.6`, igual que antes). Es una decisión válida para estabilidad, pero significa que nadie recibe parches de seguridad automáticamente — hay que revisar `npm audit` manualmente de vez en cuando (no hay Dependabot ni similar configurado).
- **[BAJO]** 0 vulnerabilidades también en `devDependencies` tras `npm audit fix`.

## 2. Estructura y componentes

- 22 archivos en `src/app`, 14 componentes en `src/components`, 8 módulos en `src/lib`. Arquitectura simple y plana, sin capas de abstracción innecesarias (no hay "feature folders" ni modelos/repositorios — se habla directo con Supabase desde donde se necesita). Para el tamaño actual del proyecto esto es razonable, no es un hallazgo negativo.
- **[BAJO]** No existe un componente `<Button>` ni `<Input>` real: `src/lib/ui.ts` exporta *strings* de clases Tailwind (`btnPrimary`, `inputClass`, etc.) que se interpolan en cada JSX. Funciona, pero no permite variantes tipadas ni composición; si el sistema de diseño crece (ver Fase 3 del pedido 2.0), conviene migrar a componentes reales.

## 3. Rutas y Server/Client Components

Ver `MAPA_DE_RUTAS.md` para el detalle completo. Puntos relevantes:

- **[MEDIO]** La home (`/`) pasó de estática a dinámica (`ƒ` en la salida de `next build`) porque ahora llama a `supabase.auth.getUser()` para decidir el CTA del header. Esto es correcto funcionalmente, pero significa que la página más visitada del sitio ya no se sirve desde el edge cache estático de Vercel — cada visita hace al menos una llamada a Supabase Auth antes de poder responder. Para el volumen actual no es un problema, pero conviene vigilarlo si el tráfico crece.
- **[BAJO]** No hay Server Actions (`"use server"`) en ningún lado; todo pasa por `supabase.from()` directo desde cliente o por API Routes. Es una elección de arquitectura válida (y arguiblemente más simple de razonar con RLS), no un defecto.

## 4. Autenticación y autorización

- Supabase Auth (email + contraseña). Confirmación de correo obligatoria (se ve en el flujo de `register/page.tsx`, pantalla "revisa tu correo"). **No verificado desde aquí**: la configuración real de Supabase Auth (longitud mínima de contraseña del lado del proveedor, protección de contraseñas filtradas, rate-limit de intentos de login) vive en el dashboard de Supabase, al que este entorno no tiene acceso — hay que revisarla manualmente.
- **[ALTO — ya corregido, dejar documentado]** El middleware (`src/proxy.ts` + `src/lib/supabase/middleware.ts`) es la única capa que decide a qué rutas puede entrar la cuenta admin. Si alguna vez se reescribe el middleware (por ejemplo al cambiar de convención de Next, como ya pasó una vez con `middleware.ts` → `proxy.ts`), hay que verificar explícitamente que la restricción de `isAdminEmail` siga ahí — no hay una prueba automatizada que lo garantice.
- **[MEDIO]** El rol (`student`/`advisor`) se fija al registrarse y no hay UI para cambiarlo ni para que un usuario tenga ambos roles. Tampoco hay restricción de RLS que impida que un usuario con rol `student` inserte una fila en `proposals` (la tabla no valida el rol, solo que `advisor_id = auth.uid()` y que no sea su propia tarea). No es explotable de forma dañina (en el peor caso, alguien "ofrece ayuda" sin ser formalmente asesor), pero es una inconsistencia de modelo de datos vs. UI que vale la pena resolver si se formaliza el marketplace (Fase 6 del pedido).
- **[BAJO]** No hay 2FA, ni límite de intentos de login visible en el código de la app (depende enteramente de lo que Supabase Auth haga por defecto, no verificado).

## 5. Tablas de Supabase y RLS

Ver `MODELO_DE_DATOS.md` para el detalle tabla por tabla. Resumen de severidad:

- **[CRÍTICO — ya corregido en `0007`]** La policy `"Advisor can update own proposal"` (creada en `0004`) no restringía el campo `status`: cualquier asesor podía, llamando directo a Supabase desde la consola del navegador (sin pasar por la UI), poner su propia propuesta en `accepted` sin que hubiera pago ni revisión del admin. Esto además activaba la policy de `tasks` que permite al asesor con propuesta `accepted` marcar la tarea como asignada/completada — es decir, un asesor podía autoasignarse y autocompletar una tarea sin que el estudiante pagara nada. **Corregido**: ahora el asesor solo puede editar su propuesta mientras siga `pending`, y la transición a `accepted` es exclusiva del endpoint de admin con service role.
- **[ALTO — ya corregido en `0007`]** Nada impedía que `advisor_id = student_id` de la misma tarea (auto-propuesta). Corregido con un `with check` adicional en el insert.
- **[MEDIO — ya corregido en `0007`]** Un estudiante podía borrar una tarea ya `assigned`/`completed`, arrastrando en cascada pagos, mensajes y reseñas reales. Corregido: el delete ahora exige `status = 'open'`.
- **[MEDIO — ya corregido en `0007`]** Subida de archivos sin límite de tamaño ni tipo validado en el servidor (el `accept="image/*"` del `<input>` es solo una sugerencia del navegador, no una validación). Corregido con `file_size_limit`/`allowed_mime_types` a nivel de bucket en Supabase Storage.
- **[BAJO]** `messages.content` no tiene límite de longitud ni rate-limit de envío por usuario — alguien podría, en teoría, enviar muchísimos mensajes muy largos a un chat. Impacto bajo (requiere ya ser participante de la tarea), pero es un vector de abuso/costo de almacenamiento no cerrado.
- **[BAJO]** `reviews` no tiene policy de `update`/`delete`: ni el propio autor puede corregir una calificación mal puesta. Es una limitación de producto, documentada aquí para que la decisión de agregarla (o no) sea consciente.

## 6. Storage

- Buckets `task-files` y `payment-proofs`, ambos privados, con políticas de ruta por `{user_id}/...` y límites de tamaño/tipo (ver arriba). **Verificado en el código de la migración**, no verificado en vivo contra el proyecto real de Supabase (no tengo credenciales de servicio en este entorno para confirmar que la migración `0007` efectivamente se corrió en producción — **esto hay que confirmarlo manualmente**, es la única manera de saber si los límites están realmente activos ahora mismo).

## 7. Pagos (manuales)

- Flujo: estudiante sube comprobante → `payments.status = 'pending_review'` → admin aprueba/rechaza en `/admin/payments` → al aprobar, cascada automática (propuesta `accepted`, tarea `assigned`, demás propuestas pendientes de esa tarea `rejected`). Lógica revisada línea por línea en `src/app/api/payments/[id]/review/route.ts` y `submit-proof/route.ts`: valida ownership, estado de la tarea/propuesta, y usa service role solo para las escrituras que RLS no permite al cliente. No se detectaron problemas nuevos.
- **[BAJO]** No hay registro de *quién* (qué admin) aprobó/rechazó cada pago ni *cuándo* — solo el estado final. Si en el futuro hay más de una persona con acceso admin, conviene auditar esto (columna `reviewed_by`/`reviewed_at`).

## 8. Chat (mensajería)

- Realtime de Supabase (`postgres_changes` sobre `messages`), RLS por `is_task_participant()`. Funciona y está correctamente aislado por tarea. **[BAJO]** Sin indicador de "escribiendo...", sin estado de leído/no leído, sin paginación (carga todos los mensajes de la tarea de una vez — para el volumen actual no es problema).

## 9. Notificaciones de WhatsApp

- Integración nueva (añadida junto con la portada rediseñada, commit `ce2a1bf`). Revisada a fondo: rate-limit de 5 notificaciones/hora por estudiante, idempotencia por tarea (PK en `task_notifications`), teléfonos nunca expuestos a estudiantes (tabla separada, RLS propia), credenciales (`WHATSAPP_TOKEN`) solo en variables de servidor (nunca `NEXT_PUBLIC_`), timeout de 10s en la llamada saliente, sanitización de parámetros de plantilla. **No se detectaron problemas de seguridad.**
- **[MEDIO — pendiente de configuración, no de código]** Sin las variables `WHATSAPP_*` configuradas en Vercel, la función no envía nada (se desactiva sola, no rompe la publicación de tareas) — **no verificado si ya están configuradas en producción**. Requiere cuenta de WhatsApp Business verificada por Meta y una plantilla aprobada; el README documenta el proceso paso a paso.
- **[BAJO]** El costo por mensaje de plantilla de Meta no está controlado por ningún presupuesto/alerta — si el número de asesores suscritos crece mucho, el costo escala linealmente sin aviso previo en la app.

## 10. Variables de entorno

Definidas en `.env.example`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME`, `WHATSAPP_TEMPLATE_LANG`, `ADMIN_WHATSAPP_PHONES`.

- Verificado por `grep` en todo `src/`: **`SUPABASE_SERVICE_ROLE_KEY` nunca se usa con prefijo `NEXT_PUBLIC_`** y solo se lee en `src/lib/supabase/admin.ts` (código exclusivo de servidor). Ningún secreto se filtra al bundle de cliente.
- **[MEDIO]** No verificado desde este entorno: qué valores están realmente cargados en Vercel (Production/Preview) en este momento, ni si `NEXT_PUBLIC_SITE_URL` ya apunta a `protareas.com` (el usuario mencionó haber comprado el dominio pero la conexión DNS/Vercel no se ha confirmado como completa en esta conversación).

## 11. Configuración de Vercel

- **[MEDIO]** No existe `vercel.json`: todo depende de la configuración por defecto del dashboard (sin headers adicionales propios de Vercel, sin redirects/rewrites declarativos, sin configuración de regiones). Esto es suficiente para el tamaño actual, pero si se agregan rewrites o redirects (por ejemplo `www.protareas.com` → `protareas.com`) convendría declararlos en código versionado en vez de solo en el dashboard.
- Headers de seguridad y CSP sí están declarados en código (`next.config.ts`, aplican sin importar el hosting). CSP usa `'unsafe-inline'` en `script-src` por necesidad de Next.js App Router (documentado en un comentario en el propio archivo); está compensado con `connect-src`/`img-src` restringidos a `self` + Supabase, `object-src none`, `frame-ancestors none`, `form-action self`.

## 12. SEO

- Metadatos base, Open Graph y plantilla de títulos ya existen (`src/app/layout.tsx`, agregados en el último patch).
- **[MEDIO]** No existe `sitemap.ts` ni `robots.ts` en `src/app/` — Google no tiene un mapa explícito del sitio ni instrucciones de rastreo declaradas en código (puede estar sirviendo un `robots.txt` por defecto de Vercel, no verificado).
- **[MEDIO]** No hay datos estructurados (JSON-LD) de ningún tipo (Organization, FAQPage, etc.) — las preguntas frecuentes de la home serían candidatas naturales a FAQPage schema para aparecer con rich snippets en buscadores.
- **[BAJO]** La imagen de Open Graph es `/logo.png` (500×500, cuadrada) — funcional pero no es una imagen diseñada para previsualización en redes (lo ideal es 1200×630).

## 13. Rendimiento

- Build de producción exitoso, sin advertencias de tamaño de bundle inusuales. Imágenes del propio proyecto usan `next/image` salvo una excepción:
- **[BAJO]** `src/app/(app)/admin/payments/page.tsx` usa `<img>` nativo en vez de `next/image` para mostrar el comprobante (señalado por ESLint como warning, no error). Es una página interna de un solo usuario (el admin), impacto de rendimiento real es mínimo, pero se puede corregir fácilmente.
- **[BAJO]** La landing nueva es larga (hero + 6 secciones) pero no usa lazy-loading de secciones ni `next/dynamic` — para el tamaño actual del contenido no genera un problema medible, pero si se agregan animaciones pesadas (Fase 4 del pedido) hay que vigilar el Time to Interactive.

## 14. Accesibilidad

- Verificado por `grep`: hay `aria-label` en los íconos sin texto del footer/NavBar y `alt` en todas las imágenes de `next/image`. El acordeón de FAQ usa `<details>/<summary>` nativo (accesible por teclado y lectores de pantalla sin JS adicional) — buena decisión de la portada nueva.
- **[MEDIO]** No se verificó contraste de color de forma sistemática (herramienta tipo axe/Lighthouse no está instalada ni se corrió en esta auditoría). El azul de marca (`#4FB8E8`) sobre blanco en texto pequeño podría no cumplir AA — **pendiente de medir, no de asumir**.
- **[BAJO]** No hay "skip to content" link ni `aria-current` en la navegación activa.

## 15. Seguridad (resumen transversal)

- Sin inyección SQL identificada (no hay SQL dinámico ni concatenación de strings en ninguna función/trigger).
- Sin XSS almacenado identificado (no hay `dangerouslySetInnerHTML` en ningún componente; React escapa todo el contenido por defecto).
- CSRF: las rutas de API son `POST` y dependen de cookies de sesión HttpOnly de Supabase; no hay token CSRF explícito, pero tampoco hay operaciones GET que cambien estado, y el origen está restringido por CSP (`form-action 'self'`). Riesgo residual bajo, no se investigó más a fondo en esta pasada (podría profundizarse si se desea, es un ítem explícito disponible para la Fase 8).
- Sin secretos filtrados en el historial de git (verificado en auditorías anteriores de esta misma conversación).
- No hay pruebas automatizadas de seguridad (no hay `npm audit` en CI porque no hay CI; no hay escaneo de dependencias programado).

## 16. Ausencia de CI/CD con verificación automática

- **[MEDIO]** No existe carpeta `.github/workflows` ni ningún otro pipeline de CI. El único "gate" antes de producción es que yo (u otra sesión de Claude) corra manualmente `npm run lint` y `npm run build` antes de entregar cambios. Si se quiere que cada Pull Request verifique esto automáticamente, hay que agregar un workflow de GitHub Actions — **no existe hoy**.

---

## Resumen ejecutivo por severidad

| Severidad | Cantidad | Estado |
|---|---|---|
| CRÍTICO | 1 | Ya corregido (`0007_security_hardening.sql`) |
| ALTO | 2 | Ambos ya corregidos (`0007`) |
| MEDIO | 11 | Abiertos — en su mayoría configuración pendiente de verificar (Vercel/Supabase Auth/WhatsApp) o deuda de producto (sin CI, sin sitemap, sin datos estructurados) |
| BAJO | 9 | Abiertos — mejoras deseables, ninguna bloqueante |

Nada de lo encontrado en esta pasada es nuevo-crítico: los hallazgos críticos/altos reales ya se habían corregido en trabajo previo de esta misma conversación. Lo que queda abierto es, en su mayoría, **configuración externa que no se puede verificar desde este entorno** (Vercel dashboard, Supabase Auth settings, si `0007`/`0008` ya corrieron en producción) y **deuda de producto/SEO/accesibilidad** razonable para el tamaño actual del proyecto.
