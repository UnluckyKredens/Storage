import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { CloseDialogActionsComponent } from '../../../../shared/components/close-dialog-actions/close-dialog-actions.component';
import { DeleteDialogBodyComponent } from '../../../../shared/components/delete-dialog-body/delete-dialog-body.component';
import { FormDialogActionsComponent } from '../../../../shared/components/form-dialog-actions/form-dialog-actions.component';
import { dialogTitle, displayValue } from '../../../../core/entity/entity-dialog';
import { NotificationService } from '../../../../shared/services/notification.service';
import { EntityDialogData } from '../../../../shared/models/ui/entity-dialog-data.model';
import { ViewState } from '../../../../shared/models/state/view-state.model';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { FormTextareaComponent } from '../../../../shared/components/form-textarea/form-textarea.component';
import { SearchSelectComponent } from '../../../../shared/components/search-select/search-select.component';
import { Product } from '../../../../shared/models/entities/product.model';
import { SelectOption } from '../../../../shared/models/ui/select-option.model';
import { ProductService } from '../../../../shared/services/product.service';
import { quantityStep } from '../../../../shared/utils/quantity';

@Component({
  selector: 'app-product-modal',
  imports: [
    FormsModule,
    MatDialogModule,
    DialogHeaderComponent,
    CloseDialogActionsComponent,
    DeleteDialogBodyComponent,
    FormDialogActionsComponent,
    MatCheckboxModule,
    FormInputComponent,
    FormTextareaComponent,
    SearchSelectComponent,
  ],
  templateUrl: './product-modal.component.html',
  styleUrls: ['../../../../shared/styles/management-modal.scss', './product-modal.component.scss'],
})
export class ProductModalComponent implements OnInit {
  readonly data = inject<EntityDialogData<Product>>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<ProductModalComponent, boolean>);
  private readonly notification = inject(NotificationService);
  state: ViewState = { status: 'idle', message: '' };
  private readonly service = inject(ProductService);

  form = {
    name: String(this.data.row?.name ?? ''),
    sku: String(this.data.row?.sku ?? ''),
    barcode: String(this.data.row?.barcode ?? ''),
    categoryId: String(this.data.row?.categoryId ?? ''),
    unitOfMeasureId: String(this.data.row?.unitOfMeasureId ?? ''),
    purchasePrice: Number(this.data.row?.purchasePrice ?? 0),
    salePrice: Number(this.data.row?.salePrice ?? 0),
    minimumQuantity: Number(this.data.row?.minimumQuantity ?? 0),
    optimumQuantity:
      this.data.row?.optimumQuantity === null || this.data.row?.optimumQuantity === undefined
        ? null
        : Number(this.data.row.optimumQuantity),
    description: String(this.data.row?.description ?? ''),
    imageUrl: String(this.data.row?.imageUrl ?? ''),
    isActive: this.data.row?.isActive === undefined ? true : Boolean(this.data.row.isActive),
  };
  categories: SelectOption[] = [];
  units: SelectOption[] = [];
  private fractionalUnits: Record<string, boolean> = {};

  get quantityStep(): number {
    return quantityStep(this.fractionalUnits[this.form.unitOfMeasureId] ?? false);
  }

  readonly title = dialogTitle(this.data, {
    details: 'Szczegóły produktu',
    delete: 'Usuń produkt',
    edit: 'Edytuj produkt',
    add: 'Dodaj produkt',
  });

  save(): void {
    this.state = { status: 'saving', message: '' };
    this.service.save(this.data.row?.productId ?? null, this.form).subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: HttpErrorResponse) => {
        this.state = { status: 'error', message: error.error?.message ?? 'Nie udało się zapisać danych.' };
        this.notification.error(this.state.message);
      },
    });
  }

  display(value: unknown): string {
    return displayValue(value);
  }

  ngOnInit(): void {
    if (this.data.mode !== 'form') return;
    this.service.getFormOptions().subscribe({
      next: (options) => {
        this.categories = options.categories;
        this.units = options.units;
        this.fractionalUnits = options.fractionalUnits;
      },
      error: () => this.notification.error('Nie udało się pobrać kategorii i jednostek miary.'),
    });
  }
}
