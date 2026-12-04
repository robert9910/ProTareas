import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  ChevronDown,
  LayoutDashboard,
  LogIn,
  MessagesSquare,
  ShieldCheck,
  Star,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Testimonials } from "@/components/Testimonials";
import { Reveal } from "@/components/home/Reveal";
import { HeroCopy } from "@/components/home/HeroCopy";
import { HeroVisual } from "@/components/home/HeroVisual";
import { Specialties } from "@/components/home/Specialties";
import { LandingMenu } from "@/components/home/LandingMenu";
import { HowItWorks } from "@/components/home/HowItWorks";
import { WHATSAPP_URL } from "@/lib/contact";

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

const FAQS = [
  {
    q: "¿Cuánto cuesta usar ProTareas?",
    a: "Crear tu cuenta y publicar tareas es gratis. Solo pagas la propuesta que tú elijas; cada asesor indica su precio y tú decides.",
  },
  {
    q: "¿Cómo se paga?",
    a: "Al aceptar una propuesta pagas con Mercado Pago (tarjeta, saldo u otros medios que ofrezca) o por depósito o transferencia, subiendo la foto del comprobante. Cuando Mercado Pago acredita el pago o nuestro equipo verifica el comprobante, la tarea se asigna a tu asesor.",
  },
  {
    q: "¿Qué pasa si no recibo mi trabajo o no quedo conforme?",
    a: "Mientras tu solicitud siga abierta y sin pago verificado, puedes cancelarla sin costo. Ya asignada, tu asesor te entrega los archivos en la plataforma y tú los apruebas o le pides cambios: el proyecto solo se cierra cuando lo apruebas. Si hay un problema, escríbenos: no hay reembolsos automáticos, pero revisamos cada caso y podemos reasignar a otro asesor o devolver tu pago total o parcialmente (Términos, sección 4).",
  },
  {
    q: "¿Qué materias cubren?",
    a: "Prepa y universidad en prácticamente cualquier materia: ciencias exactas, programación, negocios, derecho, redacción e idiomas. Si tienes duda, publica tu tarea y verás qué asesores responden.",
  },
  {
    q: "¿Cuánto cobra ProTareas a los asesores?",
    a: "Una comisión del 10 % sobre el precio de cada propuesta que el estudiante acepta y paga; enviar propuestas es gratis. Por ejemplo, si tu propuesta es de $500, recibes $450. Te pagamos por transferencia cuando el estudiante aprueba tu entrega.",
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

  const primaryHref = user ? "/tasks/new" : "/register";

  return (
    <main className="flex flex-col bg-paper">
      {/* Encabezado */}
      <header className="sticky top-0 z-30 border-b border-stone-soft bg-paper/90 backdrop-blur">
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex shrink-0 items-center gap-2 text-lg font-extrabold text-night">
            <Image src="/logo-mark.png" alt="" width={40} height={40} className="size-10" priority />
            ProTareas
          </Link>
          <nav className="hidden items-center gap-5 whitespace-nowrap text-sm font-semibold text-night/60 lg:flex">
            <a href="#especialidades" className="transition hover:text-brand-dark">
              Especialidades
            </a>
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
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-night px-4 py-2 text-sm font-semibold text-paper transition hover:bg-night-soft"
              >
                <LayoutDashboard className="size-4" />
                Ir a mi panel
              </Link>
            ) : (
              <>
                <span className="hidden sm:block">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-2 border-stone-soft px-4 py-2 text-sm font-semibold text-night transition hover:bg-stone-soft/40"
                  >
                    <LogIn className="size-4" />
                    Iniciar sesión
                  </Link>
                </span>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-night px-4 py-2 text-sm font-semibold text-paper transition hover:bg-night-soft"
                >
                  <UserPlus className="hidden size-4 min-[400px]:block" />
                  Crear cuenta
                </Link>
              </>
            )}
            <LandingMenu signedIn={Boolean(user)} />
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-night">
        <div className="pointer-events-none absolute -right-24 top-0 size-[30rem] rounded-full bg-brand/10 blur-[100px]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-4 pb-28 pt-16 md:grid-cols-[1.15fr_1fr] md:pb-36 md:pt-24">
          <HeroCopy primaryHref={primaryHref} />
          <HeroVisual />
        </div>

        {/* Transición hacia la siguiente sección */}
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="absolute -bottom-px left-0 h-16 w-full text-paper sm:h-20"
          aria-hidden="true"
        >
          <path d="M0 80 C 360 0, 1080 0, 1440 80 Z" fill="currentColor" />
        </svg>
      </section>

      {/* Especialidades */}
      <section id="especialidades" className="scroll-mt-20 bg-paper px-4 pb-20 pt-4">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-wide text-brand-dark">
              Un ecosistema, cuatro especialidades
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-night sm:text-4xl">
              El apoyo correcto para cada tipo de proyecto
            </h2>
          </Reveal>
          <div className="mt-12">
            <Specialties exploreHref={primaryHref} />
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="scroll-mt-20 bg-stone-soft/40 px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-night">Cómo funciona</h2>
            <p className="mt-3 text-night/60">De la idea a la entrega, en cuatro pasos.</p>
          </Reveal>
          <div className="mt-14">
            <HowItWorks />
          </div>
        </div>
      </section>

      {/* Beneficios */}
      <section className="bg-paper px-4 py-20">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1fr_1.4fr] md:items-center">
          <Reveal>
            <h2 className="text-3xl font-extrabold tracking-tight text-night">
              Por qué estudiantes confían en ProTareas
            </h2>
            <p className="mt-3 text-night/60">
              Desde 2023 ayudamos a estudiantes a sacar adelante sus tareas y proyectos con
              asesores que conocen la materia.
            </p>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {BENEFITS.map((b, i) => (
              <Reveal key={b.title} delay={i * 0.08}>
                <div className="h-full rounded-2xl border border-stone-soft bg-white p-5">
                  <b.icon className="size-6 text-brand-dark" />
                  <h3 className="mt-3 font-bold text-night">{b.title}</h3>
                  <p className="mt-1 text-sm text-night/60">{b.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonios */}
      <section className="bg-paper px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <Testimonials />
          </Reveal>
        </div>
      </section>

      {/* Para asesores */}
      <section id="asesores" className="scroll-mt-20 px-4 pb-20">
        <Reveal className="mx-auto max-w-6xl">
          <div className="grid gap-8 overflow-hidden rounded-3xl bg-night px-6 py-12 text-paper sm:px-12 md:grid-cols-[1.4fr_1fr] md:items-center">
            <div>
              <span className="text-sm font-bold uppercase tracking-wide text-paper/60">Para asesores</span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
                ¿Dominas una materia o herramienta? Gana dinero asesorando
              </h2>
              <p className="mt-3 max-w-xl text-paper/70">
                Tú eliges en qué proyectos participar y cuánto cobrar. Registra tu WhatsApp y te
                avisamos al instante cada vez que un estudiante publica una tarea nueva.
              </p>
              <ul className="mt-5 grid max-w-xl gap-2 text-sm text-paper/80 sm:grid-cols-3">
                <li className="rounded-xl border border-paper/15 px-4 py-3">
                  <strong className="block text-lg text-paper">10 % de comisión</strong>
                  Solo cuando te pagan. Publicar propuestas es gratis.
                </li>
                <li className="rounded-xl border border-paper/15 px-4 py-3">
                  <strong className="block text-lg text-paper">$500 → $450</strong>
                  Ejemplo: cobras $500 y recibes $450.
                </li>
                <li className="rounded-xl border border-paper/15 px-4 py-3">
                  <strong className="block text-lg text-paper">Por transferencia</strong>
                  Cuando el estudiante aprueba tu entrega.
                </li>
              </ul>
            </div>
            <div className="flex flex-col gap-3 md:items-end">
              <Link
                href={user ? "/dashboard" : "/register?rol=asesor"}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-6 py-3 font-semibold text-night shadow-sm transition hover:bg-brand/90"
              >
                Quiero ser asesor
                <ArrowRight className="size-4" />
              </Link>
              <p className="flex items-center gap-1.5 text-sm text-paper/60">
                <BellRing className="size-4" /> Avisos de proyectos nuevos por WhatsApp
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Preguntas frecuentes */}
      <section id="preguntas" className="scroll-mt-20 bg-stone-soft/40 px-4 py-20">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <h2 className="text-center text-3xl font-extrabold tracking-tight text-night">
              Preguntas frecuentes
            </h2>
          </Reveal>
          <div className="mt-10 flex flex-col gap-3">
            {FAQS.map((f, i) => (
              <Reveal key={f.q} delay={i * 0.06}>
                <details className="group rounded-xl border border-stone-soft bg-white px-5 py-4 open:shadow-md open:shadow-night/5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-night [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronDown className="size-5 shrink-0 text-night/40 transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm text-night/70">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <p className="mt-8 text-center text-sm text-night/60">
              ¿Otra duda?{" "}
              <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="font-semibold text-brand-dark hover:underline">
                Escríbenos por WhatsApp
              </a>
            </p>
          </Reveal>
        </div>
      </section>

      {/* Cierre */}
      <section className="relative overflow-hidden bg-night px-4 py-24 text-center">
        <div className="pointer-events-none absolute left-1/2 top-0 size-[26rem] -translate-x-1/2 rounded-full bg-brand/10 blur-[100px]" />
        <Reveal className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
          <Image src="/logo-mark.png" alt="" width={48} height={48} className="size-12" />
          <h2 className="text-3xl font-extrabold tracking-tight text-paper sm:text-4xl">
            Tu próximo proyecto puede empezar aquí.
          </h2>
          <Link
            href={primaryHref}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-6 py-3 text-base font-semibold text-night shadow-lg shadow-brand/20 transition hover:bg-brand/90"
          >
            Comenzar ahora
            <ArrowRight className="size-4" />
          </Link>
        </Reveal>
      </section>
    </main>
  );
}
