import { Component, Input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-form-dialog-actions',
  imports: [MatButtonModule, MatDialogModule],
  templateUrl: './form-dialog-actions.component.html',
  styleUrl: './form-dialog-actions.component.scss',
})
export class FormDialogActionsComponent {
  @Input() saving = false;
  @Input() invalid: boolean | null = false;
}
