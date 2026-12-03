// Traduce los errores reales de Supabase Auth a mensajes humanos en
// español. Se usa el `code` estable que devuelve la API (AuthApiError)
// y, como respaldo, el `status` HTTP. Nunca se muestra el mensaje crudo
// de Supabase: puede estar en inglés o incluir detalles internos.

type AuthLikeError = { code?: string; status?: number; message?: string } | null | undefined;

export type AuthContext = "login" | "register" | "recover" | "reset";

const BY_CODE: Record<string, string> = {
  invalid_credentials: "Revisa tu correo electrónico y contraseña.",
  email_not_confirmed:
    "Aún no confirmas tu correo. Abre el enlace que te enviamos para activar tu cuenta.",
  user_already_exists: "Este correo ya tiene una cuenta registrada.",
  email_exists: "Este correo ya tiene una cuenta registrada.",
  weak_password: "Esa contraseña es demasiado débil. Prueba con una más larga o combina letras, números y símbolos.",
  same_password: "La nueva contraseña debe ser distinta a la anterior.",
  email_address_invalid: "Ese correo no parece válido. Revisa que esté bien escrito.",
  signup_disabled: "Por ahora no estamos aceptando registros nuevos. Inténtalo más tarde.",
  over_email_send_rate_limit:
    "Ya enviamos varios correos a esta dirección. Espera unos minutos antes de intentarlo de nuevo.",
  // El SMTP por defecto de Supabase solo entrega a miembros del equipo del proyecto.
  email_address_not_authorized:
    "Por ahora no podemos enviar correos a esta dirección. Escríbenos por WhatsApp y te ayudamos a activar tu cuenta.",
  over_request_rate_limit:"Demasiados intentos seguidos. Espera un momento y vuelve a intentarlo.",
  user_banned: "Esta cuenta está suspendida. Escríbenos si crees que es un error.",
  session_not_found: "Tu enlace expiró. Solicita uno nuevo para continuar.",
  flow_state_expired: "Tu enlace expiró. Solicita uno nuevo para continuar.",
  otp_expired: "Tu enlace expiró. Solicita uno nuevo para continuar.",
};

export function authErrorMessage(error: AuthLikeError, context: AuthContext): string {
  if (!error) return "";
  if (error.code && BY_CODE[error.code]) return BY_CODE[error.code];

  if (error.status === 429) return BY_CODE.over_request_rate_limit;
  if (error.status === 400 && context === "login") return BY_CODE.invalid_credentials;

  // Fallo del servidor de correo de Supabase (SMTP mal configurado o caído).
  if (error.message?.toLowerCase().includes("sending") && error.message.toLowerCase().includes("email")) {
    return context === "register"
      ? "Tu cuenta no pudo activarse porque falló el envío del correo de confirmación. Inténtalo más tarde o escríbenos."
      : "No pudimos enviar el correo en este momento. Inténtalo más tarde o escríbenos.";
  }

  // Errores de red (fetch falló, sin conexión).
  if (!error.status || error.message?.toLowerCase().includes("fetch")) {
    return "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";
  }

  switch (context) {
    case "register":
      return "No pudimos crear tu cuenta. Inténtalo de nuevo en unos minutos.";
    case "recover":
      return "No pudimos enviar el correo. Inténtalo de nuevo en unos minutos.";
    case "reset":
      return "No pudimos actualizar tu contraseña. Inténtalo de nuevo.";
    default:
      return "No pudimos iniciar sesión. Inténtalo de nuevo en unos minutos.";
  }
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Medidor simple y local de fortaleza (0–4). No sustituye la política
// de Supabase; solo orienta. El mínimo duro sigue siendo 8 caracteres,
// igual que antes del rediseño.
export function passwordScore(pw: string): number {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (pw.length < 8) return Math.min(score, 1);
  return Math.min(score, 4);
}

export const PASSWORD_LABELS = ["Muy débil", "Débil", "Aceptable", "Buena", "Excelente"];
