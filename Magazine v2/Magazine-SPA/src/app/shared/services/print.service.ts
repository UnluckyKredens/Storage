import { Injectable, signal } from '@angular/core';
import { PrintDocument } from '../models/print/print-document.model';
import { PrintLabel } from '../models/print/print-label.model';

@Injectable({ providedIn: 'root' })
export class PrintService {
  readonly printDocument = signal<PrintDocument | null>(null);
  readonly printLabel = signal<PrintLabel | null>(null);

  print(printDocument: PrintDocument): void {
    this.printLabel.set(null);
    this.printDocument.set(printDocument);
    this.openPrintDialog(printDocument.title);
  }

  printShipmentLabel(printLabel: PrintLabel): void {
    this.printDocument.set(null);
    this.printLabel.set(printLabel);
    this.openPrintDialog(printLabel.title);
  }

  private openPrintDialog(title: string): void {
    setTimeout(() => {
      const pageTitle = document.title;
      document.title = title;
      document.body.classList.add('printing');
      window.print();
      document.body.classList.remove('printing');
      document.title = pageTitle;
    }, 100);
  }
}
