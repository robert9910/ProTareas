import {
  Banknote,
  Briefcase,
  Compass,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  MessagesSquare,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

export type ShellRole = "student" | "advisor" | "admin" | null;

// Solo rutas que existen. El panel del admin queda reducido a pagos
// porque el proxy lo restringe a /admin/payments.
export function navFor(role: ShellRole): NavItem[] {
  if (role === "admin") return [{ href: "/admin/payments", label: "Pagos por revisar", icon: Banknote }];
  if (role === "advisor")
    return [
      { href: "/dashboard", label: "Inicio", icon: LayoutDashboard, exact: true },
      { href: "/tasks", label: "Oportunidades", icon: Compass, exact: true },
      { href: "/tasks/accepted", label: "Mis proyectos", icon: Briefcase },
      { href: "/messages", label: "Mensajes", icon: MessagesSquare },
      { href: "/profile", label: "Perfil profesional", icon: UserRound },
    ];
  return [
    { href: "/dashboard", label: "Inicio", icon: LayoutDashboard, exact: true },
    { href: "/tasks", label: "Mis proyectos", icon: FolderKanban, exact: true },
    { href: "/dashboard#propuestas", label: "Propuestas", icon: Inbox },
    { href: "/messages", label: "Mensajes", icon: MessagesSquare },
  ];
}

export function isActive(pathname: string, item: NavItem) {
  if (item.href.includes("#")) return false;
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
}

const TITLES: [RegExp, string, string?][] = [
  [/^\/dashboard$/, "Inicio"],
  [/^\/tasks\/new$/, "Publicar solicitud"],
  [/^\/tasks\/accepted$/, "Mis proyectos"],
  [/^\/tasks\/[^/]+$/, "Detalle del proyecto"],
  [/^\/tasks$/, "Mis proyectos", "Oportunidades"],
  [/^\/messages$/, "Mensajes"],
  [/^\/profile$/, "Perfil profesional"],
  [/^\/settings$/, "Configuración"],
  [/^\/admin\/payments$/, "Pagos por revisar"],
];

export function titleFor(pathname: string, role: ShellRole) {
  for (const [re, student, advisor] of TITLES) {
    if (re.test(pathname)) return role === "advisor" && advisor ? advisor : student;
  }
  return "ProTareas";
}
