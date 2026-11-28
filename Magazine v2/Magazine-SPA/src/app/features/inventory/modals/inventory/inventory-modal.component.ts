import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { SearchSelectComponent } from '../../../../shared/components/search-select/search-select.component';
import { FormSelectComponent } from '../../../../shared/components/form-select/form-select.component';
import { InventoryItem } from '../../../../shared/models/entities/inventory-item.model';
import { SelectOption } from '../../../../shared/models/ui/select-option.model';
import { InventoryService } from '../../services/inventory.service';
import { isValidQuantity, quantityStep } from '../../../../shared/utils/quantity';
import { NotificationService } from '../../../../shared/services/notification.service';
import { EntityDialogData } from '../../../../shared/models/ui/entity-dialog-data.model';
import { ViewState } from '../../../../shared/models/state/view-state.model';
import { dialogTitle, displayValue } from '../../../../core/entity/entity-dialog';

@Component({
  selector: 'app-inventory-modal',
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    DialogHeaderComponent,
    FormInputComponent,
    FormSelectComponent,
    SearchSelectComponent,
  ],
  templateUrl: './inventory-modal.component.html',
  styleUrl: '../../../../shared/styles/management-modal.scss',
})
export class InventoryModalComponent implements OnInit {
  readonly data = inject<EntityDialogData<InventoryItem>>(MAT_DIALOG_DATA);
  private readonly notification = inject(NotificationService);
  private readonly service = inject(InventoryService);
  private readonly dialogRef = inject(MatDialogRef<InventoryModalComponent, boolean>);
  readonly title = dialogTitle(this.data, {
    details: 'Szczegóły stanu magazynowego',
    delete: 'Usuń stan magazynowy',
    edit: 'Edytuj stan magazynowy',
    add: 'Dodaj stan magazynowy',
  });

  form = {
    productId: String(this.data.row?.productId ?? ''),
    locationId: String(this.data.row?.locationId ?? ''),
    quantity: Number(this.data.row?.quantity ?? 0),
    reservedQuantity: Number(this.data.row?.reservedQuantity ?? 0),
  };
  state: ViewState = { status: 'idle', message: '' };
  private fractionalProducts: Record<string, boolean> = {};
  readonly products = signal<SelectOption[]>(this.rowOptions().products);
  readonly locations = signal<SelectOption[]>(this.rowOptions().locations);

  ngOnInit(): void {
    if (this.data.mode !== 'form') return;
    this.service.getFormOptions().subscribe({
      next: (options) => {
        this.fractionalProducts = options.fractionalProducts;
        if (this.data.row) return;
        this.products.set(options.products);
        this.locations.set(options.locations);
      },
      error: () => this.showError('Nie udało się pobrać produktów i lokalizacji.'),
    });
  }

  private rowOptions(): { products: SelectOption[]; locations: SelectOption[] } {
    const row = this.data.row;
    if (!row) return { products: [], locations: [] };
    return {
      products: [{ value: row.productId, label: row.productName }],
      locations: [{ value: row.locationId, label: `${row.warehouseName} / ${row.locationCode}` }],
    };
  }

  get quantityStep(): number {
    return quantityStep(this.fractionalProducts[this.form.productId] ?? false);
  }

  save(): void {
    if (!this.formIsValid()) return;
    this.state = { status: 'saving', message: '' };

    this.service.save(this.data.row?.id ?? null, this.form).subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: HttpErrorResponse) => {
        this.showError(error.error?.message ?? 'Nie udało się zapisać danych.');
      },
    });
  }

  display(value: unknown): string {
    return displayValue(value);
  }

  private showError(message: string): void {
    this.state = { status: 'error', message };
    this.notification.error(message);
  }

  private formIsValid(): boolean {
    if (!isValidQuantity(this.form.quantity, this.fractionalProducts[this.form.productId] ?? false)) {
      this.showError(
        this.quantityStep === 1
          ? 'Dla tej jednostki miary ilość musi być liczbą całkowitą.'
          : 'Ilość może mieć najwyżej 3 miejsca po przecinku.',
      );
      return false;
    }
    if (this.form.reservedQuantity <= this.form.quantity) return true;
    this.showError('Rezerwacja nie może przekraczać ilości.');
    return false;
  }
}
