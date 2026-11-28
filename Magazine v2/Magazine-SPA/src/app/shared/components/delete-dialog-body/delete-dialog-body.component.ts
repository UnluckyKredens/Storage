import { Component, Input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-delete-dialog-body',
  imports: [MatButtonModule, MatDialogModule],
  templateUrl: './delete-dialog-body.component.html',
  styleUrl: './delete-dialog-body.component.scss',
})
export class DeleteDialogBodyComponent {
  @Input({ required: true }) message = '';
}
