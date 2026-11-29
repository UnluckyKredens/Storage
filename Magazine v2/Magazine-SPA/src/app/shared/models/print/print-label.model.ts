import { PrintCodes } from './print-codes.model';

export interface PrintLabel {
  title: string;
  subtitle: string;
  codes: PrintCodes;
  from: { name: string; address: string | null };
  to: { name: string; address: string | null };
  itemsCount: number;
}
