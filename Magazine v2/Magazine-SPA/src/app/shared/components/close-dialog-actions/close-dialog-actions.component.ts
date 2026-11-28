import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-close-dialog-actions',
  imports: [MatButtonModule, MatDialogModule],
  templateUrl: './close-dialog-actions.component.html',
  styleUrl: './close-dialog-actions.component.scss',
})
export class CloseDialogActionsComponent {}
