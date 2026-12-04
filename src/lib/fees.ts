// Comisión de ProTareas sobre el precio de cada propuesta. El estudiante
// paga el precio de la propuesta; al asesor se le paga ese precio menos
// la comisión, por transferencia, cuando el estudiante aprueba la entrega.
export const COMMISSION_RATE = 0.1;
export const COMMISSION_LABEL = "10 %";

const round = (n: number) => Math.round(n * 100) / 100;

export function commissionOf(price: number) {
  return round(Number(price) * COMMISSION_RATE);
}

/** Lo que recibe el asesor por una propuesta de `price`. */
export function advisorNet(price: number) {
  return round(Number(price) - commissionOf(price));
}
