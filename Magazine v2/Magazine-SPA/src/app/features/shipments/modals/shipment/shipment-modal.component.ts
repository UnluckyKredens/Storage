import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { FormSelectComponent } from '../../../../shared/components/form-select/form-select.component';
import { SearchSelectComponent } from '../../../../shared/components/search-select/search-select.component';
import { SelectOption } from '../../../../shared/models/ui/select-option.model';
import { ShipmentProduct } from '../../../../shared/models/entities/shipment-product.model';
import { ShipmentProductOption } from '../../../../shared/models/entities/shipment-product-option.model';
import { ShipmentService } from '../../services/shipment.service';
import { ShipmentFormItem } from '../../../../shared/models/requests/shipment-form-item.request';
import { addQuantities, isValidQuantity, quantityStep } from '../../../../shared/utils/quantity';

import { ViewState } from '../../../../shared/models/state/view-state.model';
import { NotificationService } from '../../../../shared/services/notification.service';
import { ShipmentModalData } from '../../../../shared/models/ui/shipment-modal-data.model';
import { ShipmentDraftItem } from '../../../../shared/models/ui/shipment-draft-item.model';

@Component({
  selector: 'app-shipment-modal',
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    MatProgressBarModule,
    DialogHeaderComponent,
    FormInputComponent,
    FormSelectComponent,
    SearchSelectComponent,
  ],
  templateUrl: './shipment-modal.component.html',
  styleUrls: ['../../../../shared/styles/management-modal.scss', './shipment-modal.component.scss'],
})
export class ShipmentModalComponent implements OnInit {
  readonly data = inject<ShipmentModalData>(MAT_DIALOG_DATA);
  private readonly service = inject(ShipmentService);
  private readonly fractionalProducts: Record<string, boolean> = {};
  private readonly dialogRef = inject(MatDialogRef<ShipmentModalComponent, boolean>);
  readonly modalTitle = this.data?.mode === 'request' ? 'Prośba o wysyłkę' : 'Dodaj wysyłkę';

  destinationWarehouseId = '';
  barcode = '';
  selectedProductId = '';
  quantity = 1;
  productOptions: SelectOption[] = [];
  items: ShipmentDraftItem[] = [];
  private readonly notification = inject(NotificationService);
  readonly state = signal<ViewState>({ status: 'idle', message: '' });
  loadingProduct = signal(false);

  ngOnInit(): void {
    if (!this.isRequestMode) {
      this.destinationWarehouseId = String(this.data.destinations?.[0]?.value ?? '');
    }
    this.loadProducts();
  }

  get isRequestMode(): boolean {
    return this.data.mode === 'request';
  }

  get submitLabel(): string {
    if (this.state().status === 'saving') return 'Zapisywanie...';
    return this.isRequestMode ? 'Wyślij prośbę' : 'Utwórz';
  }

  get hasBarcode(): boolean {
    return this.barcode.trim().length > 0;
  }

  get hasSelectedProduct(): boolean {
    return this.selectedProductId.trim().length > 0;
  }

  get quantityStep(): number {
    return quantityStep(this.fractionalProducts[this.selectedProductId] ?? false);
  }

  barcodeChanged(value: string | number | null): void {
    this.barcode = String(value ?? '');
    if (this.hasBarcode) this.selectedProductId = '';
  }

  productChanged(value: string | number | null): void {
    this.selectedProductId = String(value ?? '');
    if (this.hasSelectedProduct) this.barcode = '';
  }

  addItem(): void {
    const barcode = this.barcode.trim();
    const productId = this.selectedProductId.trim();
    if (barcode && productId) {
      this.showError('Użyj kodu kreskowego albo wyboru produktu, nie obu naraz.');
      return;
    }
    if ((!barcode && !productId) || this.quantity <= 0) {
      this.showError('Podaj kod kreskowy albo wybierz produkt oraz ilość większą od zera.');
      return;
    }

    this.state.set({ status: 'idle', message: '' });
    this.loadingProduct.set(true);
    const lookupMode = barcode ? 'barcode' : 'product';
    const request = barcode ? this.service.getProductByBarcode(barcode) : this.service.getProduct(productId);

    request.subscribe({
      next: (product) => {
        this.loadingProduct.set(false);
        if (this.addProduct(product, lookupMode)) {
          this.barcode = '';
          this.selectedProductId = '';
          this.quantity = 1;
        }
      },
      error: (error: HttpErrorResponse) => {
        this.loadingProduct.set(false);
        this.showError(error.error?.message ?? 'Nie znaleziono produktu.');
      },
    });
  }

  removeItem(index: number): void {
    this.items.splice(index, 1);
  }

  save(): void {
    if (!this.isRequestMode && !this.destinationWarehouseId) {
      this.showError('Wybierz magazyn docelowy.');
      return;
    }
    if (this.items.length === 0) {
      this.showError(
        this.isRequestMode
          ? 'Dodaj co najmniej jedną pozycję zapotrzebowania.'
          : 'Wybierz magazyn docelowy i dodaj co najmniej jedną pozycję.',
      );
      return;
    }
    const invalidItem = this.items.find((item) => !this.isRequestMode && item.quantity > item.availableQuantity);
    if (invalidItem) {
      this.showError(`Brak wystarczającej ilości dla kodu ${invalidItem.barcode}.`);
      return;
    }

    this.state.set({ status: 'saving', message: '' });
    const request = this.isRequestMode
      ? this.service.createRequest({
          items: this.items.map((item) => this.toFormItem(item)),
        })
      : this.service.create({
          destinationWarehouseId: this.destinationWarehouseId,
          items: this.items.map((item) => this.toFormItem(item)),
        });

    request.subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: HttpErrorResponse) => {
        this.showError(error.error?.message ?? 'Nie udało się zapisać wysyłki.');
      },
    });
  }

  private loadProducts(): void {
    if (!this.isRequestMode) {
      const availableProducts = this.data.availableProducts ?? [];
      availableProducts.forEach((product) => (this.fractionalProducts[product.productId] = product.unitAllowsFraction));
      this.productOptions = availableProducts.map((product) => ({
        value: product.productId,
        label: this.availableProductLabel(product),
      }));
      if (availableProducts.length === 0) {
        this.showError('Brak produktów dostępnych do wysyłki w magazynie źródłowym.');
      }
      return;
    }

    this.state.set({ status: 'loading', message: '' });
    this.service.getProductOptions().subscribe({
      next: (products) => {
        products.forEach((product) => (this.fractionalProducts[product.productId] = product.unitAllowsFraction));
        this.productOptions = products.map((product) => ({
          value: product.productId,
          label: this.productLabel(product),
        }));
        this.state.set({ status: 'idle', message: '' });
      },
      error: () => {
        this.productOptions = [];
        this.state.set({ status: 'idle', message: '' });
        this.showError('Nie udało się pobrać listy produktów.');
      },
    });
  }

  private addProduct(product: ShipmentProduct, lookupMode: 'barcode' | 'product'): boolean {
    if (!this.isRequestMode && product.availableQuantity <= 0) {
      this.showError(`Produkt ${product.name} nie ma dostępnego stanu w tym magazynie.`);
      return false;
    }
    if (!this.isRequestMode && this.quantity > product.availableQuantity) {
      this.showError(`Dostępne jest tylko ${product.availableQuantity} szt. dla kodu ${product.barcode}.`);
      return false;
    }

    if (!isValidQuantity(this.quantity, product.unitAllowsFraction)) {
      this.showError(
        quantityStep(product.unitAllowsFraction) === 1
          ? `Dla produktu ${product.name} ilość musi być liczbą całkowitą.`
          : 'Ilość może mieć najwyżej 3 miejsca po przecinku.',
      );
      return false;
    }

    const existing = this.items.find((item) => item.productId === product.productId);
    if (existing) {
      if (!this.isRequestMode && addQuantities(existing.quantity, this.quantity) > product.availableQuantity) {
        this.showError(`Dostępne jest tylko ${product.availableQuantity} szt. dla kodu ${product.barcode}.`);
        return false;
      }
      existing.quantity = addQuantities(existing.quantity, this.quantity);
      existing.availableQuantity = product.availableQuantity;
      return true;
    }

    this.items.push({
      productId: product.productId,
      productName: product.name,
      sku: product.sku,
      barcode: product.barcode,
      availableQuantity: product.availableQuantity,
      unitSymbol: product.unitSymbol,
      quantity: this.quantity,
      lookupMode,
    });
    return true;
  }

  private toFormItem(item: ShipmentDraftItem): ShipmentFormItem {
    return item.lookupMode === 'barcode'
      ? { barcode: item.barcode, quantity: item.quantity }
      : { productId: item.productId, quantity: item.quantity };
  }

  private productLabel(product: ShipmentProductOption): string {
    return `${product.name} / ${product.sku} / ${product.barcode}`;
  }

  private availableProductLabel(product: ShipmentProduct): string {
    return `${product.name} / ${product.sku} / ${product.barcode} / dostępne: ${product.availableQuantity}`;
  }

  private showError(message: string): void {
    this.state.set({ status: 'error', message });
    this.notification.error(message);
  }
}
