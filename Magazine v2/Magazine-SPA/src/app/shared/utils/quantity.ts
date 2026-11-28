// Mirrors QuantityRules.FractionalSymbols in the API: only these units accept fractional quantities.
const FRACTIONAL_UNIT_SYMBOLS = new Set([
  'kg',
  'g',
  't',
  'm',
  'mb',
  'cm',
  'mm',
  'l',
  'ml',
  'm2',
  'm3',
]);

/** Adds two quantities without floating-point noise (the API accepts at most 3 decimal places). */
export function addQuantities(a: number, b: number): number {
  return Math.round((a + b) * 1000) / 1000;
}

export function allowsFraction(unitSymbol: string | null | undefined): boolean {
  return !!unitSymbol && FRACTIONAL_UNIT_SYMBOLS.has(unitSymbol.trim().toLowerCase());
}

/** True when the value fits the unit: whole numbers for pieces, at most 3 decimals for fractional units. */
export function isValidQuantity(value: number, unitSymbol: string | null | undefined): boolean {
  if (!Number.isFinite(value)) return false;
  if (!allowsFraction(unitSymbol)) return Number.isInteger(value);
  return Math.round(value * 1000) / 1000 === value;
}

/** Input step for a quantity: whole pieces by default, 0.001 for units that can be fractional. */
export function quantityStep(unitSymbol: string | null | undefined): number {
  return allowsFraction(unitSymbol) ? 0.001 : 1;
}
