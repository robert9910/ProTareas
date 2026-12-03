"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { LifeBuoy, LogOut, PanelLeftClose, PanelLeftOpen, Plus, Settings, X } from "lucide-react";
import { WHATSAPP_URL } from "@/lib/contact";
import { isActive, navFor } from "./nav";
import type { ShellUser } from "./AppShell";
import { useLogout } from "./useLogout";

export function Sidebar({
  user,
  badges,
  collapsed,
  onToggle,
  onClose,
}: {
  user: ShellUser;
  badges: Record<string, number>;
  collapsed: boolean;
  onToggle?: () => void;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const { logout, pending } = useLogout();
  const items = navFor(user.role);
  const isAdmin = user.role === "admin";

  const itemClass = (active: boolean) =>
    `group relative flex h-11 items-center gap-3 rounded-md px-3 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
      active ? "bg-white/[0.08] text-paper" : "text-paper/60 hover:bg-white/[0.05] hover:text-paper"
    } ${collapsed ? "justify-center px-0" : ""}`;

  return (
    <aside className="flex h-full flex-col bg-night text-paper" aria-label="Navegación principal">
      <div className={`flex h-16 shrink-0 items-center gap-2 border-b border-white/[0.07] ${collapsed ? "justify-center px-2" : "justify-between px-5"}`}>
        <Link
          href={isAdmin ? "/admin/payments" : "/dashboard"}
          className="flex items-center gap-2.5 rounded font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-brand"
          aria-label="ProTareas, ir al inicio"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-paper">
            <Image src="/logo-mark.png" alt="" width={28} height={28} className="size-7" />
          </span>
          {!collapsed && <span className="text-[17px]">ProTareas</span>}
        </Link>
        {onClose && (
          <button onClick={onClose} aria-label="Cerrar menú" className="rounded p-1.5 text-paper/60 hover:text-paper">
            <X className="size-5" />
          </button>
        )}
      </div>

      {user.role === "student" && (
        <div className={`pt-5 ${collapsed ? "px-3" : "px-4"}`}>
          <Link
            href="/tasks/new"
            title={collapsed ? "Publicar solicitud" : undefined}
            className={`flex h-11 items-center justify-center gap-2 rounded-md bg-brand text-[14px] font-semibold text-night transition hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper ${collapsed ? "" : "px-4"}`}
          >
            <Plus className="size-4" strokeWidth={2.5} />
            {!collapsed && "Publicar solicitud"}
          </Link>
        </div>
      )}

      <nav className={`flex-1 overflow-y-auto py-5 ${collapsed ? "px-3" : "px-3"}`}>
        {!collapsed && (
          <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-paper/35">
            {user.role === "advisor" ? "Espacio de trabajo" : user.role === "admin" ? "Administración" : "Tus proyectos"}
          </p>
        )}
        <ul className="flex flex-col gap-0.5">
          {items.map((item) => {
            const active = isActive(pathname, item);
            const count = badges[item.href] ?? 0;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  className={itemClass(active)}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-brand"
                      transition={{ duration: 0.25 }}
                    />
                  )}
                  <Icon className={`size-[18px] shrink-0 ${active ? "text-brand" : ""}`} />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  {count > 0 && (
                    <span
                      aria-label={`${count} pendientes`}
                      className={
                        collapsed
                          ? "absolute right-2 top-2 size-2 rounded-full bg-brand"
                          : "min-w-6 rounded-full bg-brand/15 px-1.5 py-0.5 text-center font-mono text-[11px] text-brand"
                      }
                    >
                      {collapsed ? "" : count > 99 ? "99+" : count}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className={`flex flex-col gap-0.5 border-t border-white/[0.07] py-3 ${collapsed ? "px-3" : "px-3"}`}>
        {!isAdmin && (
          <Link href="/settings" title={collapsed ? "Configuración" : undefined} className={itemClass(pathname === "/settings")} aria-current={pathname === "/settings" ? "page" : undefined}>
            <Settings className="size-[18px] shrink-0" />
            {!collapsed && "Configuración"}
          </Link>
        )}
        <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" title={collapsed ? "Ayuda y soporte" : undefined} className={itemClass(false)}>
          <LifeBuoy className="size-[18px] shrink-0" />
          {!collapsed && <span className="flex-1">Ayuda y soporte</span>}
        </a>
        <button onClick={logout} disabled={pending} title={collapsed ? "Cerrar sesión" : undefined} className={`${itemClass(false)} disabled:opacity-50`}>
          <LogOut className="size-[18px] shrink-0" />
          {!collapsed && (pending ? "Cerrando…" : "Cerrar sesión")}
        </button>
        {onToggle && (
          <button
            onClick={onToggle}
            aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
            aria-expanded={!collapsed}
            className={`${itemClass(false)} mt-1 text-paper/40`}
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
            {!collapsed && <span className="text-[13px]">Contraer</span>}
          </button>
        )}
      </div>
    </aside>
  );
}
