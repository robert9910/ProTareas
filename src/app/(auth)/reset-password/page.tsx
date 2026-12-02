import type { Metadata } from "next";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const metadata: Metadata = { title: "Nueva contraseña" };

// Ruta privada: el proxy redirige a /login si no hay sesión. La sesión
// la crea /auth/callback al abrir el enlace de recuperación.
export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
