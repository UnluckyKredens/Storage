import { Component, Input } from '@angular/core';
import { PrintDocument } from '../../models/print/print-document.model';
import { PrintParty } from '../../models/print/print-party.model';
import { formatPrintDateTime } from '../../utils/print-format';

@Component({
  selector: 'app-print-document',
  templateUrl: './print-document.component.html',
  styleUrl: './print-document.component.scss',
})
export class PrintDocumentComponent {
  @Input({ required: true }) doc!: PrintDocument;

  get meta(): [string, string | null | undefined][] {
    return this.doc.meta.filter(([, value]) => !!value);
  }

  get notes(): [string, string | null | undefined][] {
    return (this.doc.notes ?? []).filter(([, value]) => !!value);
  }

  partyLines(party: PrintParty): (string | null | undefined)[] {
    return party.lines.filter((line) => !!line);
  }

  dateTime(value: string | Date | null | undefined): string {
    return formatPrintDateTime(value);
  }

  now(): string {
    return formatPrintDateTime(new Date());
  }
}
