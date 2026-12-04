import Link from "next/link";
import { CONTACT_EMAIL, WHATSAPP_DISPLAY, WHATSAPP_URL } from "@/lib/contact";

export const metadata = {
  title: "Términos de Servicio",
};

export default function TermsPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-10 text-sm text-ink/80">
      <Link href="/" className="text-sm font-medium text-brand-dark hover:underline">
        ← ProTareas
      </Link>

      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Términos de Servicio</h1>
      <p className="text-ink/50">Última actualización: 4 de diciembre de 2026</p>


      <h2 className="mt-2 font-bold text-ink">1. Qué es ProTareas</h2>
      <p>
        ProTareas es una plataforma que conecta estudiantes con asesores académicos
        independientes que brindan asesoría y apoyo en tareas y proyectos académicos. ProTareas
        no es parte de la relación de servicio entre estudiante y asesor: actúa
        únicamente como intermediario tecnológico y de cobro.
      </p>

      <h2 className="mt-2 font-bold text-ink">2. Cuentas y roles</h2>
      <p>
        Al registrarte eliges un rol (estudiante o asesor). Eres responsable de la
        veracidad de la información que proporciones y de mantener la confidencialidad
        de tu contraseña.
      </p>

      <h2 className="mt-2 font-bold text-ink">3. Publicación de tareas y propuestas</h2>
      <p>
        Los estudiantes publican tareas con una descripción y, opcionalmente, un
        presupuesto y archivos adjuntos. Los asesores pueden enviar propuestas con un
        precio y mensaje. El estudiante decide libremente qué propuesta aceptar.
      </p>

      <h2 className="mt-2 font-bold text-ink">4. Pagos</h2>
      <p>
        Al aceptar una propuesta, el estudiante paga a través de Mercado Pago (tarjeta,
        saldo u otros medios que ofrezca Mercado Pago) o por depósito o transferencia
        bancaria a la cuenta del negocio, subiendo una foto o captura del comprobante. La
        propuesta queda confirmada y la tarea asignada al asesor cuando Mercado Pago
        acredita el pago o cuando el equipo de ProTareas verifica el comprobante. Si un
        pago con Mercado Pago llega cuando la solicitud ya fue asignada a otra propuesta,
        se devuelve completo de forma automática.
      </p>
      <p>
        El asesor entrega el trabajo dentro de la plataforma. El estudiante puede aprobar
        la entrega o pedir cambios; el proyecto se cierra cuando el estudiante aprueba la
        entrega.
      </p>
      <p>
        Antes de que un pago sea verificado, el estudiante puede cancelar su tarea
        libremente (mientras siga en estado &quot;abierta&quot;) sin ningún cargo. Una
        vez que el pago fue verificado y la tarea asignada, no hay reembolsos
        automáticos ni garantizados. Si el asesor no entrega, hay un problema con el
        trabajo o cualquier otra inconformidad, el estudiante debe contactar a ProTareas
        por los medios listados en la sección 7; cada caso se revisa individualmente y
        la resolución (reembolso total, parcial o reasignación a otro asesor) queda a
        discreción de ProTareas según las circunstancias.
      </p>

      <p>
        Por cada proyecto pagado, ProTareas cobra al asesor una comisión del 10 % sobre el
        precio de su propuesta. El asesor recibe el 90 % restante por transferencia bancaria
        una vez que el estudiante aprueba la entrega. Enviar propuestas no tiene costo.
      </p>

      <h2 className="mt-2 font-bold text-ink">5. Conducta esperada</h2>
      <p>
        Está prohibido el uso de la plataforma para plagio, fraude académico o cualquier
        actividad ilegal. ProTareas se reserva el derecho de suspender cuentas que
        incumplan estos términos.
      </p>

      <h2 className="mt-2 font-bold text-ink">6. Limitación de responsabilidad</h2>
      <p>
        ProTareas no garantiza la calidad del trabajo entregado por los asesores ni es
        responsable de disputas entre estudiante y asesor fuera de lo gestionado por la
        plataforma. El uso del servicio es bajo tu propio riesgo.
      </p>

      <h2 className="mt-2 font-bold text-ink">7. Contacto</h2>
      <p>
        Para dudas, soporte o disputas sobre un pago, escríbenos a{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand-dark hover:underline">
          {CONTACT_EMAIL}
        </a>{" "}
        o por WhatsApp al{" "}
        <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="font-medium text-brand-dark hover:underline">
          {WHATSAPP_DISPLAY}
        </a>
        .
      </p>
    </main>
  );
}
