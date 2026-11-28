import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { FormTextareaComponent } from '../../../../shared/components/form-textarea/form-textarea.component';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { PurchaseOrderService } from '../../services/purchase-order.service';
import { PurchaseOrderReceiveModalData } from '../../../../shared/models/ui/purchase-order-receive-modal-data.model';
import { ViewState } from '../../../../shared/models/state/view-state.model';
import { NotificationService } from '../../../../shared/services/notification.service';

@Component({
  selector: 'app-purchase-order-receive-modal',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatDialogModule, DialogHeaderComponent, FormTextareaComponent],
  templateUrl: './purchase-order-receive-modal.component.html',
  styleUrls: ['../../../../shared/styles/management-modal.scss', './purchase-order-receive-modal.component.scss'],
})
export class PurchaseOrderReceiveModalComponent {
  readonly data = inject<PurchaseOrderReceiveModalData>(MAT_DIALOG_DATA);
  private readonly service = inject(PurchaseOrderService);
  private readonly dialogRef = inject(MatDialogRef<PurchaseOrderReceiveModalComponent, boolean>);

  checkedItemIds = new Set<string>();
  notes = '';
  private readonly notification = inject(NotificationService);
  readonly state = signal<ViewState>({ status: 'idle', message: '' });

  get allChecked(): boolean {
    return this.data.order.items.length > 0 && this.data.order.items.every((item) => this.checkedItemIds.has(item.id));
  }

  toggleItem(itemId: string, checked: boolean): void {
    if (checked) this.checkedItemIds.add(itemId);
    else this.checkedItemIds.delete(itemId);
  }

  save(): void {
    if (!this.allChecked) {
      this.showError('Potwierdź wszystkie pozycje z checklisty.');
      return;
    }

    this.state.set({ status: 'saving', message: '' });
    this.service
      .receive(this.data.order.id, {
        checkedItemIds: [...this.checkedItemIds],
        notes: this.notes.trim() || null,
      })
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (error: HttpErrorResponse) => {
          this.showError(error.error?.message ?? 'Nie udało się przyjąć zamówienia.');
        },
      });
  }

  private showError(message: string): void {
    this.state.set({ status: 'error', message });
    this.notification.error(message);
  }
}
