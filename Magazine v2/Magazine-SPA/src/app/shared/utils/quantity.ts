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

export function addQuantities(a: number, b: number): number {
  return Math.round((a + b) * 1000) / 1000;
}

export function allowsFraction(unitSymbol: string | null | undefined): boolean {
  return !!unitSymbol && FRACTIONAL_UNIT_SYMBOLS.has(unitSymbol.trim().toLowerCase());
}

export function isValidQuantity(value: number, unitSymbol: string | null | undefined): boolean {
  if (!Number.isFinite(value)) return false;
  if (!allowsFraction(unitSymbol)) return Number.isInteger(value);
  return Math.round(value * 1000) / 1000 === value;
}

export function quantityStep(unitSymbol: string | null | undefined): number {
  return allowsFraction(unitSymbol) ? 0.001 : 1;
}
