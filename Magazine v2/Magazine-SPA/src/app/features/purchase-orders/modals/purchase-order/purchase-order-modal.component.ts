import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { FormTextareaComponent } from '../../../../shared/components/form-textarea/form-textarea.component';
import { SearchSelectComponent } from '../../../../shared/components/search-select/search-select.component';
import { PurchaseOrderProduct } from '../../../../shared/models/entities/purchase-order-product.model';
import { SelectOption } from '../../../../shared/models/ui/select-option.model';
import { PurchaseOrderService } from '../../services/purchase-order.service';
import { addQuantities, isValidQuantity, quantityStep } from '../../../../shared/utils/quantity';
import { PurchaseOrderModalData } from '../../../../shared/models/ui/purchase-order-modal-data.model';
import { PurchaseOrderDraftItem } from '../../../../shared/models/ui/purchase-order-draft-item.model';
import { ViewState } from '../../../../shared/models/state/view-state.model';
import { NotificationService } from '../../../../shared/services/notification.service';

@Component({
  selector: 'app-purchase-order-modal',
  imports: [
    FormsModule,
    CurrencyPipe,
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    DialogHeaderComponent,
    FormInputComponent,
    FormTextareaComponent,
    SearchSelectComponent,
  ],
  templateUrl: './purchase-order-modal.component.html',
  styleUrls: ['../../../../shared/styles/management-modal.scss', './purchase-order-modal.component.scss'],
})
export class PurchaseOrderModalComponent {
  readonly data = inject<PurchaseOrderModalData>(MAT_DIALOG_DATA);
  private readonly service = inject(PurchaseOrderService);
  private readonly dialogRef = inject(MatDialogRef<PurchaseOrderModalComponent, boolean>);

  contractorId = this.data.pageData.suppliers[0]?.id ?? '';
  selectedProductId = '';
  quantity = 1;
  unitPrice: number | null = null;
  notes = '';
  items: PurchaseOrderDraftItem[] = [];
  private readonly notification = inject(NotificationService);
  readonly state = signal<ViewState>({ status: 'idle', message: '' });

  get supplierOptions(): SelectOption[] {
    return this.data.pageData.suppliers.map((supplier) => ({
      value: supplier.id,
      label: `${supplier.name} / NIP ${supplier.taxNumber}`,
    }));
  }

  get productOptions(): SelectOption[] {
    return this.data.pageData.products.map((product) => ({
      value: product.productId,
      label: `${product.name} / ${product.sku} / ${product.barcode}`,
    }));
  }

  get quantityStep(): number {
    return quantityStep(this.findProduct(this.selectedProductId)?.unitAllowsFraction ?? false);
  }

  get totalValue(): number {
    return this.items.reduce((sum, item) => sum + item.totalPrice, 0);
  }

  productChanged(value: string | number | null): void {
    this.selectedProductId = String(value ?? '');
    const product = this.findProduct(this.selectedProductId);
    this.unitPrice = product?.purchasePrice ?? null;
  }

  addItem(): void {
    const product = this.findProduct(this.selectedProductId);
    if (!product || this.quantity <= 0 || this.unitPrice === null || this.unitPrice < 0) {
      this.showError('Wybierz produkt, ilość większą od zera i poprawną cenę.');
      return;
    }

    if (!isValidQuantity(this.quantity, product.unitAllowsFraction)) {
      this.showError(
        this.quantityStep === 1
          ? 'Dla tej jednostki miary ilość musi być liczbą całkowitą.'
          : 'Ilość może mieć najwyżej 3 miejsca po przecinku.',
      );
      return;
    }

    const existing = this.items.find((item) => item.productId === product.productId && item.unitPrice === this.unitPrice);
    if (existing) {
      existing.quantity = addQuantities(existing.quantity, this.quantity);
      existing.unitPrice = this.unitPrice;
      existing.totalPrice = existing.quantity * existing.unitPrice;
    } else {
      this.items.push({
        productId: product.productId,
        productName: product.name,
        sku: product.sku,
        barcode: product.barcode,
        quantity: this.quantity,
        unitPrice: this.unitPrice,
        totalPrice: this.quantity * this.unitPrice,
      });
    }
    this.selectedProductId = '';
    this.quantity = 1;
    this.unitPrice = null;
  }

  removeItem(index: number): void {
    this.items.splice(index, 1);
  }

  save(): void {
    if (!this.contractorId) {
      this.showError('Wybierz dostawcę.');
      return;
    }
    if (this.items.length === 0) {
      this.showError('Dodaj co najmniej jedną pozycję zamówienia.');
      return;
    }

    this.state.set({ status: 'saving', message: '' });
    this.service
      .create({
        contractorId: this.contractorId,
        items: this.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        notes: this.notes.trim() || null,
      })
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (error: HttpErrorResponse) => {
          this.showError(error.error?.message ?? 'Nie udało się utworzyć zamówienia.');
        },
      });
  }

  private findProduct(productId: string): PurchaseOrderProduct | undefined {
    return this.data.pageData.products.find((product) => product.productId === productId);
  }

  private showError(message: string): void {
    this.state.set({ status: 'error', message });
    this.notification.error(message);
  }
}
