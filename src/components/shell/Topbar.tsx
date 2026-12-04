"use client";

import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Bell, ChevronDown, LogOut, Menu, Search, Settings, UserRound } from "lucide-react";
import type { ShellData } from "@/lib/dashboard/notifications";
import type { ShellUser } from "./AppShell";
import { titleFor } from "./nav";
import { NotificationsPanel, useUnread } from "./NotificationsPanel";
import { useLogout } from "./useLogout";

export function Topbar({ user, data, onMenu }: { user: ShellUser; data: ShellData; onMenu: () => void }) {
  const pathname = usePathname();
  const title = titleFor(pathname, user.role);
  const { unread, markAllRead } = useUnread(data.notifications);
  const pendingCount = unread + data.attention.length;

  return (
    <header className="sticky top-0 z-30 border-b border-stone-soft bg-paper/90 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          onClick={onMenu}
          aria-label="Abrir menú"
          className="-ml-1 rounded-md p-2 text-night/70 hover:bg-stone-soft/60 lg:hidden"
        >
          <Menu className="size-5" />
        </button>

        <h1 className="min-w-0 flex-1 truncate font-display text-[1.6rem] leading-none tracking-[-0.01em] text-night">
          {title}
        </h1>

        {(user.role === "student" || user.role === "advisor") && (
          <Suspense fallback={null}>
            <SearchBox role={user.role} />
          </Suspense>
        )}

        <Popover
          label={pendingCount ? `Notificaciones, ${pendingCount} pendientes` : "Notificaciones"}
          onOpen={() => {}}
          onClose={markAllRead}
          trigger={
            <span className="relative flex size-10 items-center justify-center rounded-md text-night/70 transition hover:bg-stone-soft/60 hover:text-night">
              <Bell className="size-[19px]" />
              {pendingCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-brand-dark px-1 font-mono text-[10px] leading-4 text-white"
                >
                  {pendingCount > 9 ? "9+" : pendingCount}
                </motion.span>
              )}
            </span>
          }
          panelClass="w-[min(92vw,380px)]"
        >
          {(close) => <NotificationsPanel data={data} onNavigate={close} />}
        </Popover>

        <UserMenu user={user} />
      </div>
    </header>
  );
}

function SearchBox({ role }: { role: "student" | "advisor" }) {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const [q, setQ] = useState(pathname === "/tasks" ? params.get("q") ?? "" : "");
  const [mobileOpen, setMobileOpen] = useState(false);
  const placeholder = role === "advisor" ? "Buscar solicitudes" : "Buscar en mis proyectos";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = q.trim();
    setMobileOpen(false);
    router.push(query ? `/tasks?q=${encodeURIComponent(query)}` : "/tasks");
  };

  return (
    <>
      <form role="search" onSubmit={submit} className="relative hidden md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-night/40" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-10 w-56 rounded-md border border-stone-soft bg-white/70 pl-9 pr-3 text-sm text-night outline-none transition-[width,border-color] placeholder:text-night/40 focus:w-72 focus:border-night/30 focus:bg-white"
        />
      </form>

      {/* En pantallas angostas: botón que abre el buscador bajo la barra. */}
      <button
        type="button"
        onClick={() => setMobileOpen((v) => !v)}
        aria-label={mobileOpen ? "Cerrar búsqueda" : placeholder}
        aria-expanded={mobileOpen}
        className="flex size-10 items-center justify-center rounded-md text-night/70 transition hover:bg-stone-soft/60 hover:text-night md:hidden"
      >
        <Search className="size-[19px]" />
      </button>
      {mobileOpen && (
        <form role="search" onSubmit={submit} className="absolute inset-x-0 top-full border-b border-stone-soft bg-paper px-4 py-3 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-night/40" />
            <input
              type="search"
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setMobileOpen(false)}
              placeholder={placeholder}
              aria-label={placeholder}
              className="h-11 w-full rounded-md border border-stone-soft bg-white pl-9 pr-3 text-[15px] text-night outline-none placeholder:text-night/40 focus:border-night/30"
            />
          </div>
        </form>
      )}
    </>
  );
}

function UserMenu({ user }: { user: ShellUser }) {
  const { logout, pending } = useLogout();
  const initial = (user.name ?? user.email).trim().charAt(0).toUpperCase();
  const roleLabel = user.role === "advisor" ? "Asesor" : user.role === "student" ? "Estudiante" : "Administración";

  return (
    <Popover
      label="Menú de usuario"
      trigger={
        <span className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 transition hover:bg-stone-soft/60">
          <span className="flex size-8 items-center justify-center rounded-md bg-night font-display text-lg text-paper">
            {initial}
          </span>
          <ChevronDown className="hidden size-4 text-night/50 sm:block" />
        </span>
      }
      panelClass="w-64"
    >
      {(close) => (
        <div className="flex flex-col">
          <div className="border-b border-stone-soft px-4 py-3">
            <p className="truncate font-semibold text-night">{user.name ?? "Tu cuenta"}</p>
            <p className="truncate text-[13px] text-night/55">{user.email}</p>
            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-brand-dark">{roleLabel}</p>
          </div>
          <div className="flex flex-col p-1.5">
            {user.role === "advisor" && (
              <MenuLink href="/profile" onClick={close} icon={<UserRound className="size-4" />}>
                Perfil profesional
              </MenuLink>
            )}
            {user.role !== "admin" && (
              <MenuLink href="/settings" onClick={close} icon={<Settings className="size-4" />}>
                Configuración
              </MenuLink>
            )}
            <button
              onClick={logout}
              disabled={pending}
              className="flex items-center gap-2.5 rounded px-3 py-2 text-left text-sm text-night/80 hover:bg-stone-soft/60 disabled:opacity-50"
            >
              <LogOut className="size-4" />
              {pending ? "Cerrando sesión…" : "Cerrar sesión"}
            </button>
          </div>
        </div>
      )}
    </Popover>
  );
}

function MenuLink({ href, onClick, icon, children }: { href: string; onClick: () => void; icon: ReactNode; children: ReactNode }) {
  return (
    <Link href={href} onClick={onClick} className="flex items-center gap-2.5 rounded px-3 py-2 text-sm text-night/80 hover:bg-stone-soft/60">
      {icon}
      {children}
    </Link>
  );
}

// Popover accesible mínimo: botón con aria-expanded, cierra con Escape
// y clic fuera, devuelve el foco al botón.
function Popover({
  trigger,
  label,
  children,
  panelClass,
  onOpen,
  onClose,
}: {
  trigger: ReactNode;
  label: string;
  children: (close: () => void) => ReactNode;
  panelClass?: string;
  onOpen?: () => void;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    onClose?.();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        btn.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        ref={btn}
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => {
          if (open) close();
          else {
            setOpen(true);
            onOpen?.();
          }
        }}
        className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
      >
        {trigger}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className={`absolute right-0 top-[calc(100%+8px)] z-50 origin-top-right overflow-hidden rounded-md border border-stone-soft bg-white shadow-[0_24px_48px_-16px_rgba(11,34,54,0.25)] ${panelClass ?? ""}`}
          >
            {children(close)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
