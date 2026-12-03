import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Destino de los enlaces de las plantillas de correo propias
// (supabase/templates/*.html), que apuntan a:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=<tipo>
//
// A diferencia del flujo PKCE de /auth/callback, verificar el token_hash
// funciona aunque el enlace se abra en otro navegador o dispositivo
// (p. ej. la app de Gmail en el celular).
const DESTINO: Partial<Record<EmailOtpType, string>> = {
  signup: "/dashboard",
  email: "/dashboard",
  recovery: "/reset-password",
  email_change: "/dashboard",
};

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, request.url));

  if (!tokenHash || !type || !(type in DESTINO)) {
    return redirectTo("/login?aviso=enlace");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) return redirectTo("/login?aviso=enlace");

  return redirectTo(DESTINO[type]!);
}
