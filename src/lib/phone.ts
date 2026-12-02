/**
 * Normaliza un número al formato internacional sin "+" que pide la API
 * (ej. "646 258 7803" → "526462587803"). Si son 10 dígitos se asume
 * México (+52). Regresa null si no parece un número válido.
 */
export function normalizePhone(input: string | null | undefined): string | null {
  if (!input) return null;
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 10) digits = `52${digits}`;
  // Formato viejo de celulares mexicanos: 52 1 XXXXXXXXXX
  if (digits.length === 13 && digits.startsWith("521")) digits = `52${digits.slice(3)}`;
  return /^[0-9]{11,15}$/.test(digits) ? digits : null;
}
