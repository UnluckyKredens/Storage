import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { StorefrontOrderModalData } from '../../../../shared/models/ui/storefront-order-modal-data.model';
import { StorefrontPackingService } from '../../services/storefront-packing.service';
import { ViewState } from '../../../../shared/models/state/view-state.model';
import { NotificationService } from '../../../../shared/services/notification.service';

@Component({
  selector: 'app-storefront-order-ship-modal',
  imports: [FormsModule, MatButtonModule, MatDialogModule, DialogHeaderComponent],
  templateUrl: './storefront-order-ship-modal.component.html',
  styleUrl: './storefront-order-ship-modal.component.scss',
})
export class StorefrontOrderShipModalComponent {
  readonly data = inject<StorefrontOrderModalData>(MAT_DIALOG_DATA);
  private readonly service = inject(StorefrontPackingService);
  private readonly dialogRef = inject(MatDialogRef<StorefrontOrderShipModalComponent, boolean>);

  readonly carriers = ['InPost', 'DPD', 'DHL', 'UPS', 'FedEx', 'Poczta Polska', 'GLS'];
  private readonly notification = inject(NotificationService);
  readonly state = signal<ViewState>({ status: 'idle', message: '' });
  carrierName = '';
  trackingNumber = '';

  save(): void {
    if (!this.carrierName.trim() || this.state().status === 'saving') return;
    this.state.set({ status: 'saving', message: '' });
    this.service.ship(this.data.order.id, this.carrierName, this.trackingNumber.trim() || null).subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: HttpErrorResponse) => {
        this.showError(error.error?.message ?? 'Nie udało się zapisać wysyłki.');
      },
    });
  }

  private showError(message: string): void {
    this.state.set({ status: 'error', message });
    this.notification.error(message);
  }
}
