import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PrintDocumentComponent } from './shared/components/print-document/print-document.component';
import { PrintLabelComponent } from './shared/components/print-label/print-label.component';
import { PrintService } from './shared/services/print.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, PrintDocumentComponent, PrintLabelComponent],
  templateUrl: './app.html',
})
export class App {
  readonly print = inject(PrintService);
}
