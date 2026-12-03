import Link from "next/link";
import { CONTACT_EMAIL, WHATSAPP_DISPLAY, WHATSAPP_URL } from "@/lib/contact";

export const metadata = {
  title: "Aviso de Privacidad",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-10 text-sm text-ink/80">
      <Link href="/" className="text-sm font-medium text-brand-dark hover:underline">
        ← ProTareas
      </Link>

      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Aviso de Privacidad</h1>
      <p className="text-ink/50">Última actualización: 1 de diciembre de 2026</p>


      <h2 className="mt-2 font-bold text-ink">1. Datos que recopilamos</h2>
      <ul className="list-disc pl-5">
        <li>Correo electrónico y contraseña (gestionados por Supabase Auth).</li>
        <li>Rol (estudiante o asesor), materias, bio y tarifa (si eres asesor).</li>
        <li>
          Número de WhatsApp, si eres asesor y decides registrarlo para recibir avisos de
          tareas nuevas. No se muestra a otros usuarios y puedes borrarlo o desactivar los
          avisos desde tu perfil en cualquier momento.
        </li>
        <li>Contenido de tareas, propuestas y mensajes que publiques.</li>
        <li>Archivos que subas como adjuntos a tus tareas.</li>
        <li>
          Datos de pago: ProTareas no almacena números de tarjeta ni cuentas bancarias.
          Los pagos con tarjeta los procesa Mercado Pago, a quien compartimos tu correo
          para el recibo; de ese pago solo guardamos su identificador, monto y estado.
          Si pagas por transferencia, guardamos la foto o captura del comprobante que
          subas y el estado de su verificación (pendiente, aprobado, rechazado).
        </li>
      </ul>

      <h2 className="mt-2 font-bold text-ink">2. Para qué usamos tus datos</h2>
      <p>
        Para operar la plataforma: mostrar tareas y propuestas a las partes relevantes,
        procesar pagos, permitir mensajería entre estudiante y asesor, calcular
        calificaciones y, si lo activaste, avisarte por WhatsApp de tareas nuevas.
      </p>

      <h2 className="mt-2 font-bold text-ink">3. Con quién compartimos datos</h2>
      <p>
        Con Supabase (hosting de base de datos, autenticación y almacenamiento de
        archivos/comprobantes) y con Meta (WhatsApp Business), únicamente para enviar
        los avisos de tareas nuevas a quienes registraron su número. No vendemos tus
        datos a terceros.
      </p>

      <h2 className="mt-2 font-bold text-ink">4. Tus derechos (ARCO)</h2>
      <p>
        Puedes solicitar acceso, rectificación, cancelación u oposición sobre tus datos
        personales escribiendo a{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand-dark hover:underline">
          {CONTACT_EMAIL}
        </a>
        . Responderemos tu solicitud en un plazo razonable.
      </p>

      <h2 className="mt-2 font-bold text-ink">5. Contacto</h2>
      <p>
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand-dark hover:underline">
          {CONTACT_EMAIL}
        </a>{" "}
        · WhatsApp:{" "}
        <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="font-medium text-brand-dark hover:underline">
          {WHATSAPP_DISPLAY}
        </a>
      </p>
    </main>
  );
}
