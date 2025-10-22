import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { StorefrontOrderHistory } from '../../models/storefront.models';
import { printSalesDocument } from './print-sales-document';

@Component({
  selector: 'app-storefront-order-details-modal',
  imports: [
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatDialogModule,
    DialogHeaderComponent,
  ],
  templateUrl: './storefront-order-details-modal.component.html',
  styleUrl: './storefront-order-details-modal.component.scss',
})
export class StorefrontOrderDetailsModalComponent {
  readonly data = inject<{ order: StorefrontOrderHistory }>(MAT_DIALOG_DATA);

  print(): void {
    printSalesDocument(this.data.order);
  }
}
