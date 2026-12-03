"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// El footer del sitio no aplica dentro del espacio de trabajo (que ya
// tiene su propia navegación y ocupa toda la altura).
const APP_PREFIXES = ["/dashboard", "/tasks", "/messages", "/profile", "/settings", "/admin"];

export function FooterGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (APP_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))) return null;
  return <>{children}</>;
}
