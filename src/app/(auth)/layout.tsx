import { Instrument_Serif } from "next/font/google";
import { AuthShell } from "@/components/auth/AuthShell";

// Tipografía editorial solo para las páginas de acceso. next/font la
// descarga en build y la sirve desde el propio dominio (cumple la CSP).
const display = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={display.variable}>
      <AuthShell>{children}</AuthShell>
    </div>
  );
}
