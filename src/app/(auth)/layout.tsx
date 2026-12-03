import { AuthShell } from "@/components/auth/AuthShell";

// La serif editorial (--font-display) se carga en el layout raíz.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
