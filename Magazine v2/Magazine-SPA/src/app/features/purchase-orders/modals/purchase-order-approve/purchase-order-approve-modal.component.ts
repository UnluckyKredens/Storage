import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { FormTextareaComponent } from '../../../../shared/components/form-textarea/form-textarea.component';
import { PurchaseOrderService } from '../../services/purchase-order.service';
import { PurchaseOrderApproveModalData } from '../../../../shared/models/ui/purchase-order-approve-modal-data.model';
import { ViewState } from '../../../../shared/models/state/view-state.model';
import { NotificationService } from '../../../../shared/services/notification.service';

@Component({
  selector: 'app-purchase-order-approve-modal',
  imports: [FormsModule, MatButtonModule, MatDialogModule, DialogHeaderComponent, FormInputComponent, FormTextareaComponent],
  templateUrl: './purchase-order-approve-modal.component.html',
  styleUrls: ['../../../../shared/styles/management-modal.scss'],
})
export class PurchaseOrderApproveModalComponent {
  readonly data = inject<PurchaseOrderApproveModalData>(MAT_DIALOG_DATA);
  private readonly service = inject(PurchaseOrderService);
  private readonly dialogRef = inject(MatDialogRef<PurchaseOrderApproveModalComponent, boolean>);

  invoiceNumber = '';
  paperDocumentNumber = '';
  notes = this.data.order.notes ?? '';
  private readonly notification = inject(NotificationService);
  readonly state = signal<ViewState>({ status: 'idle', message: '' });

  save(): void {
    if (!this.invoiceNumber.trim() || !this.paperDocumentNumber.trim()) {
      this.showError('Podaj numer faktury i numer dokumentu papierowego.');
      return;
    }

    this.state.set({ status: 'saving', message: '' });
    this.service
      .approve(this.data.order.id, {
        invoiceNumber: this.invoiceNumber.trim(),
        paperDocumentNumber: this.paperDocumentNumber.trim(),
        notes: this.notes.trim() || null,
      })
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (error: HttpErrorResponse) => {
          this.showError(error.error?.message ?? 'Nie udało się zaakceptować zamówienia.');
        },
      });
  }

  private showError(message: string): void {
    this.state.set({ status: 'error', message });
    this.notification.error(message);
  }
}
