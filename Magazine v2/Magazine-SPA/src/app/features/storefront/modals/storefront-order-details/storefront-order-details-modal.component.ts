import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { StorefrontOrderModalData } from '../../../../shared/models/ui/storefront-order-modal-data.model';
import { salesDocument } from '../../pages/storefront-orders/print-sales-document';
import { PrintService } from '../../../../shared/services/print.service';

@Component({
  selector: 'app-storefront-order-details-modal',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, MatButtonModule, MatDialogModule, DialogHeaderComponent],
  templateUrl: './storefront-order-details-modal.component.html',
  styleUrl: './storefront-order-details-modal.component.scss',
})
export class StorefrontOrderDetailsModalComponent {
  readonly data = inject<StorefrontOrderModalData>(MAT_DIALOG_DATA);
  private readonly printService = inject(PrintService);

  print(): void {
    this.printService.print(salesDocument(this.data.order));
  }
}
