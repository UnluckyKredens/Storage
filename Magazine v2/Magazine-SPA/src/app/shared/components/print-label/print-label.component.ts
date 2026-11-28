import { Component, Input } from '@angular/core';
import { PrintLabel } from '../../models/print/print-label.model';

@Component({
  selector: 'app-print-label',
  templateUrl: './print-label.component.html',
  styleUrl: './print-label.component.scss',
})
export class PrintLabelComponent {
  @Input({ required: true }) label!: PrintLabel;
}
