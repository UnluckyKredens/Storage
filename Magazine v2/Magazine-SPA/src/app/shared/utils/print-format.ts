export function taxLine(taxNumber: string | null | undefined): string | null {
  return taxNumber ? `NIP: ${taxNumber}` : null;
}

export function formatPrintDate(value: string | Date | null | undefined): string {
  if (!value) return '';
  return new Date(value).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\./g, '-');
}

export function formatPrintDateTime(value: string | Date | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  const time = date.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  return `${formatPrintDate(date)} ${time}`;
}

export function formatPrintMoney(value: number): string {
  return value.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
