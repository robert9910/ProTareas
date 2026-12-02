import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  ChevronDown,
  ClipboardList,
  CreditCard,
  HandCoins,
  LayoutDashboard,
  LogIn,
  MessagesSquare,
  ShieldCheck,
  Star,
  UserPlus,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Testimonials } from "@/components/Testimonials";
import { btnPrimary, btnSecondary } from "@/lib/ui";
import { WHATSAPP_URL } from "@/lib/contact";

const STEPS = [
  {
    icon: ClipboardList,
    title: "Publica tu tarea",
    text: "Describe lo que necesitas, adjunta tus archivos y, si quieres, indica tu presupuesto y fecha límite.",
  },
  {
    icon: HandCoins,
    title: "Recibe propuestas",
    text: "Los asesores te envían su precio y un mensaje. Compara su perfil y calificaciones.",
  },
  {
    icon: CreditCard,
    title: "Elige y confirma",
    text: "Aceptas la propuesta que más te convenga y confirmas tu pago. Lo verificamos antes de asignar al asesor.",
  },
  {
    icon: MessagesSquare,
    title: "Trabaja con tu asesor",
    text: "Platica directo con tu asesor en el chat de la plataforma hasta recibir tu entrega y califícalo al final.",
  },
];

const BENEFITS = [
  {
    icon: Star,
    title: "Asesores calificados",
    text: "Cada asesor tiene un historial de calificaciones de estudiantes reales.",
  },
  {
    icon: ShieldCheck,
    title: "Pago verificado",
    text: "Revisamos cada comprobante antes de que inicie el trabajo, y te acompañamos si algo no sale bien.",
  },
  {
    icon: BadgeCheck,
    title: "Tú pones el precio",
    text: "Publicar es gratis. Indica tu presupuesto y elige entre varias propuestas.",
  },
  {
    icon: MessagesSquare,
    title: "Todo en un solo lugar",
    text: "Archivos, chat y estado de tu tarea en tu panel, sin perder nada en conversaciones sueltas.",
  },
];

const SUBJECTS = [
  "Matemáticas",
  "Cálculo",
  "Estadística",
  "Física",
  "Química",
  "Biología",
  "Programación",
  "Contabilidad",
  "Administración",
  "Derecho",
  "Ensayos y redacción",
  "Inglés",
];

const FAQS = [
  {
    q: "¿Cuánto cuesta usar ProTareas?",
    a: "Crear tu cuenta y publicar tareas es gratis. Solo pagas la propuesta que tú elijas; cada asesor indica su precio y tú decides.",
  },
  {
    q: "¿Cómo se paga?",
    a: "Al aceptar una propuesta haces un depósito o transferencia y subes la foto del comprobante. Nuestro equipo lo verifica y en ese momento la tarea se asigna a tu asesor.",
  },
  {
    q: "¿Qué pasa si no recibo mi trabajo o no quedo conforme?",
    a: "Mientras tu pago no se haya verificado puedes cancelar sin costo. Si ya pagaste y hay un problema, escríbenos: revisamos cada caso y podemos reasignar a otro asesor o hacer un reembolso total o parcial.",
  },
  {
    q: "¿Qué materias cubren?",
    a: "Prepa y universidad en prácticamente cualquier materia: ciencias exactas, programación, negocios, derecho, redacción e idiomas. Si tienes duda, publica tu tarea y verás qué asesores responden.",
  },
  {
    q: "¿Cómo me convierto en asesor?",
    a: "Crea una cuenta eligiendo “Asesor”, completa tu perfil con tus materias y registra tu WhatsApp. Te avisaremos al instante cada vez que se publique una tarea nueva.",
  },
];

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex flex-col bg-surface-alt">
      {/* Encabezado */}
      <header className="sticky top-0 z-20 border-b border-ink/5 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 text-lg font-extrabold text-ink">
            <Image src="/logo-mark.png" alt="" width={40} height={40} className="size-10" priority />
            ProTareas
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold text-ink/60 md:flex">
            <a href="#como-funciona" className="transition hover:text-brand-dark">
              Cómo funciona
            </a>
            <a href="#asesores" className="transition hover:text-brand-dark">
              Para asesores
            </a>
            <a href="#preguntas" className="transition hover:text-brand-dark">
              Preguntas
            </a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link href="/dashboard" className={btnPrimary}>
                <LayoutDashboard className="size-4" />
                Ir a mi panel
              </Link>
            ) : (
              <>
                <span className="hidden sm:block">
                  <Link href="/login" className={`${btnSecondary} whitespace-nowrap`}>
                    <LogIn className="size-4" />
                    Iniciar sesión
                  </Link>
                </span>
                <Link href="/login" className="whitespace-nowrap px-2 text-sm font-semibold text-ink/70 sm:hidden">
                  Entrar
                </Link>
                <Link href="/register" className={`${btnPrimary} whitespace-nowrap`}>
                  <UserPlus className="size-4" />
                  Crear cuenta
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-white">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-brand/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 size-[22rem] rounded-full bg-brand-dark/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-[1.1fr_1fr] md:py-24">
          <div className="flex flex-col gap-6">
            <span className="w-fit rounded-full bg-brand/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-dark">
              Prepa y universidad · Todas las materias
            </span>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl">
              Ayuda académica de confianza,{" "}
              <span className="text-brand-dark">cuando la necesitas</span>
            </h1>
            <p className="max-w-xl text-lg text-ink/60">
              Publica tu tarea o proyecto, recibe propuestas de asesores calificados y elige la
              que mejor se ajuste a tu tiempo y presupuesto.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={user ? "/tasks/new" : "/register"} className={`${btnPrimary} px-6 py-3 text-base`}>
                Publicar mi tarea gratis
                <ArrowRight className="size-4" />
              </Link>
              <a href="#como-funciona" className={`${btnSecondary} px-6 py-3 text-base`}>
                Ver cómo funciona
              </a>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/60">
              <li className="flex items-center gap-1.5">
                <BadgeCheck className="size-4 text-status-completed" /> Registro gratis
              </li>
              <li className="flex items-center gap-1.5">
                <BadgeCheck className="size-4 text-status-completed" /> Pagos verificados
              </li>
              <li className="flex items-center gap-1.5">
                <BadgeCheck className="size-4 text-status-completed" /> Asesores con calificaciones
              </li>
            </ul>
          </div>

          {/* Ilustración: así se ve una tarea con propuestas */}
          <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
            <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-xl shadow-ink/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-ink/40">Tu tarea</span>
                <span className="rounded-full bg-status-open/15 px-2 py-0.5 text-xs font-semibold text-brand-dark">
                  Abierta
                </span>
              </div>
              <p className="mt-2 font-bold text-ink">Cálculo integral: ejercicios del capítulo 5</p>
              <p className="mt-1 text-sm text-ink/50">Presupuesto $350 · Entrega el viernes</p>
              <div className="mt-4 flex flex-col gap-2">
                {[
                  { name: "Asesor · Matemáticas", price: "$320", rating: "4.9" },
                  { name: "Asesor · Ingeniería", price: "$350", rating: "4.8" },
                ].map((p) => (
                  <div
                    key={p.name}
                    className="flex items-center justify-between rounded-xl border border-ink/10 bg-surface-alt px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex size-8 items-center justify-center rounded-full bg-brand/15">
                        <Users className="size-4 text-brand-dark" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-ink">{p.name}</p>
                        <p className="flex items-center gap-1 text-xs text-ink/50">
                          <Star className="size-3 fill-status-pending text-status-pending" /> {p.rating}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-ink">{p.price}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-6 -left-4 flex items-center gap-2 rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm shadow-lg shadow-ink/10 sm:-left-10">
              <BellRing className="size-4 text-status-completed" />
              <span className="font-semibold text-ink">2 propuestas nuevas</span>
            </div>
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="scroll-mt-20 px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-ink">Cómo funciona</h2>
            <p className="mt-3 text-ink/60">Cuatro pasos, sin vueltas.</p>
          </div>
          <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.title} className="relative rounded-2xl border border-ink/10 bg-white p-6 shadow-md shadow-ink/5">
                <span className="absolute right-5 top-5 text-4xl font-extrabold text-ink/5">{i + 1}</span>
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand/10">
                  <step.icon className="size-5 text-brand-dark" />
                </span>
                <h3 className="mt-4 font-bold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm text-ink/60">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Beneficios */}
      <section className="bg-white px-4 py-20">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1fr_1.4fr] md:items-center">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-ink">
              Por qué estudiantes confían en ProTareas
            </h2>
            <p className="mt-3 text-ink/60">
              Desde 2023 ayudamos a estudiantes a sacar adelante sus tareas y proyectos con
              asesores que conocen la materia.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {SUBJECTS.map((s) => (
                <span key={s} className="rounded-full border border-ink/10 bg-surface-alt px-3 py-1 text-sm text-ink/70">
                  {s}
                </span>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {BENEFITS.map((b) => (
              <div key={b.title} className="rounded-2xl border border-ink/10 bg-surface-alt p-5">
                <b.icon className="size-6 text-brand-dark" />
                <h3 className="mt-3 font-bold text-ink">{b.title}</h3>
                <p className="mt-1 text-sm text-ink/60">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonios */}
      <section className="px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <Testimonials />
        </div>
      </section>

      {/* Para asesores */}
      <section id="asesores" className="scroll-mt-20 px-4 pb-20">
        <div className="mx-auto grid max-w-6xl gap-8 overflow-hidden rounded-3xl bg-brand-dark px-6 py-12 text-white sm:px-12 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <span className="text-sm font-bold uppercase tracking-wide text-white/60">Para asesores</span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              ¿Dominas una materia? Gana dinero asesorando
            </h2>
            <p className="mt-3 max-w-xl text-white/80">
              Tú eliges en qué tareas participar y cuánto cobrar. Registra tu WhatsApp y te
              avisamos al instante cada vez que un estudiante publica una tarea nueva.
            </p>
          </div>
          <div className="flex flex-col gap-3 md:items-end">
            <Link
              href={user ? "/dashboard" : "/register?rol=asesor"}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-6 py-3 font-semibold text-brand-dark shadow-sm transition hover:bg-white/90"
            >
              Quiero ser asesor
              <ArrowRight className="size-4" />
            </Link>
            <p className="flex items-center gap-1.5 text-sm text-white/70">
              <BellRing className="size-4" /> Avisos de tareas nuevas por WhatsApp
            </p>
          </div>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section id="preguntas" className="scroll-mt-20 bg-white px-4 py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-ink">
            Preguntas frecuentes
          </h2>
          <div className="mt-10 flex flex-col gap-3">
            {FAQS.map((f) => (
              <details
                key={f.q}
                className="group rounded-xl border border-ink/10 bg-surface-alt px-5 py-4 open:bg-white open:shadow-md open:shadow-ink/5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-ink/40 transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm text-ink/70">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-ink/60">
            ¿Otra duda?{" "}
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="font-semibold text-brand-dark hover:underline">
              Escríbenos por WhatsApp
            </a>
          </p>
        </div>
      </section>

      {/* CTA final */}
      <section className="px-4 py-20">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-ink">¿Listo para empezar?</h2>
          <p className="text-ink/60">Publica tu primera tarea en menos de dos minutos.</p>
          <Link href={user ? "/tasks/new" : "/register"} className={`${btnPrimary} px-6 py-3 text-base`}>
            Publicar mi tarea gratis
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
