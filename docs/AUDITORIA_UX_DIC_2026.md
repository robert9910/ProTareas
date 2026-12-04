# Seguimiento de la auditoría UX, QA y mercado (3 dic 2026)

Estado de cada hallazgo después de los cambios del 4 dic 2026 (migración `0011`).

## Resueltos en código

| ID | Qué se hizo |
|---|---|
| TEC-01 / UX-06 | Las solicitudes abiertas vencen al terminar el día de su fecha límite: no aparecen en Oportunidades ni cuentan en métricas, no admiten propuestas (server action + RLS `0011`) y el estudiante las ve como "Vencida" con botón **Cancelar solicitud**. No se modificó ninguna solicitud existente: la de "Administracion financiera" deja de mostrarse sola y su dueño puede cancelarla. |
| TEC-02 | Formatos ampliados en solicitudes y entregas (Excel, CSV, PowerPoint, ZIP, SPSS, R, Python, AutoCAD, SolidWorks…), 50 MB, nombres de archivo seguros. Para varios archivos en una solicitud se pide un ZIP (las entregas ya aceptan 5 archivos). |
| TEC-03 | `/tasks/new` redirige a quien no es estudiante; la RLS `0011` solo deja publicar a `role = 'student'`. |
| TEC-04 | Presupuesto mínimo $50 (opcional) y fecha límite a partir de mañana, en el formulario y en la RLS. Mensajes de error claros en español. |
| TEC-05 | 404 propio en español; `robots.txt` y `sitemap.xml` públicos; sin sesión solo las rutas privadas llevan al login. |
| TEC-06 | Títulos de página en `/tasks/new`, `/tasks/[id]` (materia), `/profile` y `/admin/payments`. |
| TEC-07 | El ancla `#propuestas` existe también con el panel vacío. |
| TEC-11 (parcial) | Radios del registro con nombre en español; sin `main` anidado en `/tasks/new`. |
| UX-02 | La FAQ ya menciona Mercado Pago, el flujo de entregas y remite a la sección 4 de los Términos; ya no sugiere reembolsos automáticos. |
| UX-04 | Menú en la portada móvil (secciones + iniciar sesión), objetivos de 44 px, sin scroll horizontal a 375 px. |
| UX-15 | "1 solicitud abierta" en singular; las tarjetas dicen "Publicada hace…" / "Publicada el…". |

## Requieren decisión o datos del negocio (no se inventaron)

| ID | Qué falta |
|---|---|
| UX-01 | Correo con dominio propio (p. ej. soporte@protareas.com) y responsable legal (nombre o razón social, domicilio) para el Aviso de Privacidad. Revisión de un abogado. |
| UX-03 | Comisión de ProTareas, plazo y método de pago al asesor. El panel de dinero ya registra los pagos a asesores, pero el porcentaje lo define el negocio. |
| UX-05 | Postura de integridad académica en los textos de la portada. |
| UX-08 | Rangos de precio orientativos (deben salir de precios reales). |
| UX-09 | Fuente del "4.9" y reseñas verificables. |

## Pendientes (mediano plazo)

TEC-08 (editar/retirar propuestas), TEC-09 (skeletons), TEC-10 (buscador móvil), UX-07 (avisos al estudiante), UX-10 (perfil mínimo y verificación), UX-11 (directorio), UX-12, UX-13, UX-14, UX-16.
