import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Destino de los enlaces que envía Supabase Auth por correo
// (confirmación de cuenta y recuperación de contraseña). Intercambia el
// código PKCE por una sesión en cookies y redirige a `next`.
//
// Requiere que <SITE_URL>/auth/callback esté en Authentication → URL
// Configuration → Redirect URLs del proyecto de Supabase.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(searchParams.get("next"));
  const isSignup = next === "/dashboard";

  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, request.url));

  // Supabase rechazó el enlace (expirado, ya usado…).
  if (searchParams.get("error") || searchParams.get("error_code")) {
    return redirectTo("/login?aviso=enlace");
  }

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return redirectTo(next);
    // En registro, Supabase ya verificó el correo antes de redirigir con
    // el código; si el intercambio falla (p. ej. se abrió en otro
    // navegador) la cuenta sí quedó confirmada: basta con iniciar sesión.
    return redirectTo(isSignup ? "/login?aviso=confirmado" : "/login?aviso=enlace");
  }

  // Plantillas de correo personalizadas con {{ .TokenHash }}.
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return redirectTo(type === "recovery" ? "/reset-password" : next);
  }

  return redirectTo("/login?aviso=enlace");
}

// Solo rutas internas, para no convertir esto en un redirect abierto.
function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/dashboard";
  }
  return value;
}
