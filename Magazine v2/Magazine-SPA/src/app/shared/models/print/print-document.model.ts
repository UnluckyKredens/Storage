import { PrintCodes } from './print-codes.model';
import { PrintColumn } from './print-column.model';
import { PrintParty } from './print-party.model';
import { PrintSignature } from './print-signature.model';

export interface PrintDocument {
  title: string;
  heading: string;
  meta: [label: string, value: string | null | undefined][];
  parties?: PrintParty[];
  columns: PrintColumn[];
  rows: (string | number)[][];
  summary?: [label: string, value: string][];
  notes?: [label: string, value: string | null | undefined][];
  codes?: PrintCodes;
  signatures?: PrintSignature[];
}
