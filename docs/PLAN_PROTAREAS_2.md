# Plan ProTareas 2.0 — propuesta y puntos que necesitan tu autorización

Este documento cierra la Fase 1 (auditoría). Antes de tocar una sola línea de las Fases 2-10, hay decisiones que **no puedo tomar por ti** porque dependen de hechos de tu negocio que no tengo, o porque cambian el rumbo de algo que ya está en producción y a punto de promocionarse. Te las marco explícitamente, como pide tu propia instrucción ("si una decisión puede afectar datos, pagos, autenticación o producción, detente y solicita autorización").

## 0. Contexto que vale la pena tener presente

Hace apenas unos commits terminamos un rediseño completo de la portada (hero, cómo funciona, beneficios, testimonios, FAQ) pensado específicamente para el lanzamiento en Facebook que ibas a hacer. Ese trabajo ya está en GitHub y parece listo para promocionarse. Este pedido de "ProTareas 2.0" es un salto mucho más grande: no es un ajuste sobre esa portada, es reconstruir la identidad visual desde cero (dirección "SaaS premium + editorial", animaciones con GSAP/Motion, páginas de servicios nuevas, dashboards rediseñados). Son dos proyectos distintos y quiero confirmar contigo cuál es la prioridad real antes de invertir tiempo en el más grande.

## 1. El punto que más me preocupa: los servicios listados

El pedido especifica tres categorías de servicio con herramientas concretas:

- **Investigación académica**: tareas, ensayos, tesis, tesinas, protocolos, revisiones bibliográficas, presentaciones.
- **Análisis estadístico**: SPSS, Minitab, Jamovi, Excel, Python, R, Power BI.
- **Ingeniería y diseño**: SolidWorks, AutoCAD, ProModel, Photoshop, modelado, simulación.

El pedido también dice, correctamente, "no inventes testimonios, clientes, valoraciones ni estadísticas" — pero **no puedo verificar si estas herramientas específicas son servicios reales que tú o tus asesores ofrecen hoy**. Todo lo que conozco de tu negocio (los comentarios de Facebook que me pasaste, las materias mencionadas en la app) habla de tareas y asesoría académica general, nunca de SPSS, SolidWorks o AutoCAD específicamente.

Publicar páginas comerciales afirmando "hacemos SolidWorks y análisis con SPSS" cuando no tienes asesores que realmente dominen esas herramientas es un riesgo real: clientes que lleguen por esa promesa y no puedas cumplirla, con el daño de reputación que eso implica (y en algunas jurisdicciones, un problema de publicidad engañosa). **Necesito que me confirmes, herramienta por herramienta, cuáles son reales hoy** (o al menos la lista definitiva que sí puedes sostener) antes de escribir una sola página de servicio. Si la lista es aspiracional ("a futuro queremos cubrir esto"), podemos construir las páginas, pero marcándolas claramente como próximamente, no como oferta activa.

## 2. Alcance y tiempo real

Esto no es un cambio de una sesión. Juntando todas las fases: sistema de diseño nuevo + tokens, motor de animaciones, 6+ páginas comerciales nuevas con contenido real, mejoras de marketplace para 3 roles, 3 dashboards profesionales rediseñados, auditoría de seguridad de integraciones, SEO/conversión, y pruebas — es un proyecto de varias semanas de trabajo real, no algo que se resuelva en un solo intercambio de mensajes. Puedo avanzarlo por fases (como el propio pedido indica), pero quiero que la expectativa de tiempo sea realista desde ahora, no que lo descubras a la mitad.

## 3. Dependencias nuevas (GSAP / Motion)

El pedido pide evaluar GSAP y Motion (antes Framer Motion) para las animaciones de la Fase 4. Ambas son compatibles con Next.js 16 / React 19 sin problema técnico. Pero son dependencias nuevas que:
- Aumentan el peso del bundle de cliente (hay que medir cuánto, y cargarlas solo donde se usan, no globalmente).
- Obligan a convertir más componentes a `"use client"`, lo que el propio pedido pide evitar ("evita hidrataciones innecesarias").

Mi recomendación por defecto sería **Motion** (más ligera, pensada para React, se integra mejor con Server Components dejando solo las piezas animadas como cliente) en vez de GSAP (más potente pero pensada para imperative/DOM directo, típicamente más peso y más jsx en cliente). Lo dejo como recomendación, no lo instalo todavía.

## 4. Lo que SÍ puedo avanzar ya, sin esperar tu respuesta

Hay partes del pedido que no dependen de hechos de negocio ni cambian nada visible en producción, así que puedo empezarlas en cuanto confirmes que seguimos adelante con el proyecto grande:

- **Sistema de tokens de diseño** (color, tipografía, espaciado, bordes, sombras, radios, transiciones, breakpoints) como base técnica, sin aplicar todavía un rediseño visual completo.
- **Workflow de CI** (`.github/workflows`) corriendo `lint`/`build` en cada push — cierra el hallazgo MEDIO de la auditoría sobre falta de verificación automática.
- **`sitemap.ts` / `robots.ts`** y datos estructurados básicos (FAQPage con las preguntas que ya existen, que son contenido real) — cierra hallazgos MEDIO de SEO sin inventar nada.
- Revisión de accesibilidad (contraste, foco, skip-link) sobre lo que ya existe.

## 5. Orden propuesto si confirmas que seguimos con todo

1. Responder los puntos 1-3 de este documento.
2. Tokens de diseño + CI + SEO técnico (sección 4) — base segura, sin riesgo.
3. Dirección visual: te muestro 2-3 propuestas de identidad (paleta, tipografía, composición) antes de aplicarla a páginas reales, para no rehacer trabajo si no te convence la primera.
4. Rediseño de `/` con la nueva identidad (ya tenemos el contenido real de la portada actual, solo cambia el tratamiento visual) + animaciones básicas, en una rama de preview de Vercel — no en producción.
5. Páginas de servicio, solo con las herramientas que confirmes como reales (punto 1).
6. Marketplace y dashboards (estudiante → asesor → admin, en ese orden de riesgo creciente para datos reales).
7. Pruebas de los flujos críticos (auth, pagos, permisos) antes de cualquier merge a producción.

## 6. Preguntas directas que necesito que respondas

1. ¿Confirmamos que este proyecto grande tiene prioridad sobre seguir promocionando la portada que ya está lista, o prefieres lanzar primero con lo actual y trabajar 2.0 en paralelo sin prisa?
2. De la lista de herramientas (SPSS, Minitab, Jamovi, Python, R, Power BI, SolidWorks, AutoCAD, ProModel, Photoshop): ¿cuáles son servicios reales hoy?
3. ¿Motion o GSAP, o te da igual y confías en mi recomendación (Motion)?
4. ¿Avanzo ya con la sección 4 (tokens, CI, SEO técnico) mientras me respondes lo demás, o prefieres que no toque nada hasta tener las respuestas completas?

No voy a crear páginas de servicio, instalar librerías de animación, ni tocar dashboards/marketplace hasta tener esto resuelto.
