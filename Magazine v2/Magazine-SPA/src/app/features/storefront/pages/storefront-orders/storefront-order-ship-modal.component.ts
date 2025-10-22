import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { StorefrontOrderHistory } from '../../models/storefront.models';
import { StorefrontPackingService } from '../../services/storefront-packing.service';
import { NotifyingError } from '../../../../shared/utils/notifying-error';

@Component({
  selector: 'app-storefront-order-ship-modal',
  imports: [FormsModule, MatButtonModule, MatDialogModule, DialogHeaderComponent],
  templateUrl: './storefront-order-ship-modal.component.html',
  styleUrl: './storefront-order-ship-modal.component.scss',
})
export class StorefrontOrderShipModalComponent extends NotifyingError {
  readonly data = inject<{ order: StorefrontOrderHistory }>(MAT_DIALOG_DATA);
  private readonly service = inject(StorefrontPackingService);
  private readonly dialogRef = inject(MatDialogRef<StorefrontOrderShipModalComponent, boolean>);

  readonly carriers = ['InPost', 'DPD', 'DHL', 'UPS', 'FedEx', 'Poczta Polska', 'GLS'];
  readonly saving = signal(false);
  carrierName = '';
  trackingNumber = '';

  save(): void {
    if (!this.carrierName.trim() || this.saving()) return;
    this.saving.set(true);
    this.error = '';
    this.service
      .ship(this.data.order.id, this.carrierName, this.trackingNumber.trim() || null)
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          this.error = error.error?.message ?? 'Nie udało się zapisać wysyłki.';
        },
      });
  }
}
