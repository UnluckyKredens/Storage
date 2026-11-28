export function addQuantities(a: number, b: number): number {
  return Math.round((a + b) * 1000) / 1000;
}

export function isValidQuantity(value: number, allowsFraction: boolean): boolean {
  if (!Number.isFinite(value)) return false;
  if (!allowsFraction) return Number.isInteger(value);
  return Math.round(value * 1000) / 1000 === value;
}

export function quantityStep(allowsFraction: boolean): number {
  return allowsFraction ? 0.001 : 1;
}
