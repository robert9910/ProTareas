# Seguimiento de la auditoría UX, QA y mercado (3 dic 2026)

Estado de cada hallazgo después de los cambios del 4 dic 2026 (migraciones `0011` y `0012`).

## Resueltos en código

| ID | Qué se hizo |
|---|---|
| TEC-01 / UX-06 | Las solicitudes abiertas vencen al terminar el día de su fecha límite: no aparecen en Oportunidades ni cuentan en métricas, no admiten propuestas (server action + RLS `0011`) y el estudiante las ve como "Vencida" con botón **Cancelar solicitud**. No se modificó ninguna solicitud existente. |
| TEC-02 | Formatos ampliados en solicitudes y entregas (Excel, CSV, PowerPoint, ZIP, SPSS, R, Python, AutoCAD, SolidWorks…), 50 MB, nombres de archivo seguros. |
| TEC-03 | `/tasks/new` redirige a quien no es estudiante; la RLS `0011` solo deja publicar a `role = 'student'`. |
| TEC-04 | Presupuesto mínimo $50 (opcional) y fecha límite a partir de mañana, en el formulario y en la RLS. |
| TEC-05 | 404 propio en español; `robots.txt` y `sitemap.xml` públicos. |
| TEC-06 | Títulos de página en `/tasks/new`, `/tasks/[id]`, `/profile` y `/admin/payments`. |
| TEC-07 | El ancla `#propuestas` existe también con el panel vacío. |
| TEC-08 | El asesor edita precio y mensaje o retira su propuesta mientras siga pendiente y sin pago en curso (server actions + RLS `0012`, que además impide cambiar `task_id`). |
| TEC-09 | Esqueletos de carga en el detalle de solicitud y en mensajes; el chat llega renderizado desde el servidor. |
| TEC-10 | Botón de búsqueda en el encabezado móvil. |
| TEC-11 (parcial) | Radios del registro con nombre en español; sin `main` anidado en `/tasks/new`. |
| UX-02 | La FAQ menciona Mercado Pago, el flujo de entregas y remite a la sección 4 de los Términos. |
| UX-03 | Comisión del 10 % publicada en la portada, la FAQ, los Términos y el perfil del asesor; el asesor ve cuánto recibe al proponer y el panel de dinero calcula el neto (90 %) por transferencia. |
| UX-04 | Menú en la portada móvil, objetivos de 44 px, sin scroll horizontal a 375 px. |
| UX-07 | Aviso por WhatsApp al estudiante cuando recibe una propuesta (plantilla `WHATSAPP_PROPOSAL_TEMPLATE_NAME`), con preferencia propia en Configuración. |
| UX-10 (parcial) | Perfil mínimo para proponer: una materia y descripción de 30 caracteres (RLS `0012`). Foto, portafolio y verificación siguen pendientes. |
| UX-12 | El perfil explica cómo funcionan las calificaciones. |
| UX-13 | El asesor ve señales del estudiante: solicitudes publicadas, cerradas, canceladas y cómo califica. |
| UX-14 | Configuración: descargar mis datos (JSON) y eliminar cuenta (bloqueada si hay pagos o proyectos). |
| UX-15 | "1 solicitud abierta" en singular; las tarjetas dicen "Publicada hace…". |

## Decididos por el dueño

| ID | Decisión |
|---|---|
| UX-01 | Por ahora no hay dominio propio ni razón social: se mantiene el correo de Gmail. El Aviso de Privacidad debería identificar al responsable (puede ser persona física); queda pendiente. |
| UX-05 | Los textos de la portada se mantienen como están. |
| UX-08 | Sin rangos de precio: el precio depende del tipo de trabajo. |

## Pendientes

UX-09 (fuente del "4.9" y reseñas verificables), UX-10 (foto, portafolio, verificación), UX-11 (directorio de asesores), UX-16.
