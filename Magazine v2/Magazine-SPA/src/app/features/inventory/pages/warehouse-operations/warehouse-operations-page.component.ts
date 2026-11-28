import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { switchMap } from 'rxjs';
import { AccountService } from '../../../../core/auth/services/account.service';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { FormTextareaComponent } from '../../../../shared/components/form-textarea/form-textarea.component';
import { SearchSelectComponent } from '../../../../shared/components/search-select/search-select.component';
import { TableNavigationComponent } from '../../../../shared/components/table-navigation-component/table-navigation-component.component';
import { NotificationService } from '../../../../shared/services/notification.service';
import { SelectOption } from '../../../../shared/models/ui/select-option.model';
import { isValidQuantity, quantityStep } from '../../../../shared/utils/quantity';
import { WarehouseOperation } from '../../../../shared/models/entities/warehouse-operation.model';
import { InventoryService } from '../../services/inventory.service';
import { WarehouseOperationService } from '../../services/warehouse-operation.service';
import { WarehouseOperationFormItem } from '../../../../shared/models/requests/warehouse-operation-form-item.request';
import { onWarehouseChange } from '../../../../core/auth/on-warehouse-change';
import { NumberOption } from '../../../../shared/models/ui/number-option.model';
import { ViewState } from '../../../../shared/models/state/view-state.model';

@Component({
  selector: 'app-warehouse-operations-page',
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    FormInputComponent,
    FormTextareaComponent,
    SearchSelectComponent,
    TableNavigationComponent,
  ],
  templateUrl: './warehouse-operations-page.component.html',
  styleUrls: ['../../../../shared/styles/management-page.scss', './warehouse-operations-page.component.scss'],
})
export class WarehouseOperationsPageComponent implements OnInit {
  private readonly service = inject(WarehouseOperationService);
  private readonly inventoryService = inject(InventoryService);
  private readonly account = inject(AccountService);
  private readonly notification = inject(NotificationService);

  readonly displayedColumns = ['number', 'type', 'warehouseName', 'completedOnUtc', 'items'];
  readonly operationTypes: NumberOption[] = [
    { value: 1, label: 'PW' },
    { value: 2, label: 'RW' },
    { value: 3, label: 'MM' },
    { value: 4, label: 'Korekta' },
    { value: 5, label: 'Inwentaryzacja' },
  ];

  readonly operations = signal<WarehouseOperation[]>([]);
  readonly products = signal<SelectOption[]>([]);
  readonly locations = signal<SelectOption[]>([]);
  readonly state = signal<ViewState>({ status: 'idle', message: '' });
  type = 1;
  notes = '';
  items: WarehouseOperationFormItem[] = [this.emptyItem()];
  private fractionalProducts: Record<string, boolean> = {};
  private initialized = false;

  constructor() {
    onWarehouseChange(this.account, () => {
      if (this.initialized) {
        this.items = [this.emptyItem()];
        this.locations.set([]);
        this.load();
        if (this.canManage) this.loadOptions();
      }
    });
  }

  ngOnInit(): void {
    this.state.set({ status: 'loading', message: '' });
    this.account
      .load()
      .pipe(switchMap(() => this.account.loadPermissions()))
      .subscribe({
        next: () => {
          this.initialized = true;
          this.load();
          if (this.canManage) this.loadOptions();
        },
        error: (error: HttpErrorResponse) => {
          this.initialized = true;
          this.showError(error.error?.message ?? 'Nie udało się pobrać danych konta.');
        },
      });
  }

  get canManage(): boolean {
    return this.account.hasPermission('inventory.manage');
  }

  get usesSource(): boolean {
    return this.type !== 1;
  }

  get usesDestination(): boolean {
    return this.type === 1 || this.type === 3;
  }

  get usesTargetQuantity(): boolean {
    return this.type === 4 || this.type === 5;
  }

  load(): void {
    this.state.set({ status: 'loading', message: '' });
    this.service.getAll().subscribe({
      next: (rows) => {
        this.operations.set(rows);
        this.state.set({ status: 'idle', message: '' });
      },
      error: (error: HttpErrorResponse) => {
        this.showError(error.error?.message ?? 'Nie udało się pobrać dokumentów.');
      },
    });
  }

  loadOptions(): void {
    this.inventoryService.getFormOptions().subscribe({
      next: (options) => {
        this.products.set(options.products);
        this.locations.set(options.locations);
        this.fractionalProducts = options.fractionalProducts;
      },
      error: () => this.notification.error('Nie udało się pobrać produktów i lokalizacji.'),
    });
  }

  stepFor(item: WarehouseOperationFormItem): number {
    return quantityStep(this.fractionalProducts[item.productId] ?? false);
  }

  addItem(): void {
    this.items = [...this.items, this.emptyItem()];
  }

  removeItem(index: number): void {
    if (this.items.length === 1) return;
    this.items = this.items.filter((_, itemIndex) => itemIndex !== index);
  }

  save(): void {
    if (!this.canManage || this.state().status === 'saving') return;
    if (
      this.usesTargetQuantity &&
      this.items.some(
        (item) =>
          item.targetQuantity === null ||
          (item.targetQuantity as unknown) === '' ||
          !Number.isFinite(Number(item.targetQuantity)) ||
          Number(item.targetQuantity) < 0,
      )
    ) {
      this.notification.error('Podaj docelową ilość (nie mniejszą niż 0) dla każdej pozycji.');
      return;
    }
    const badItem = this.items.find(
      (item) =>
        !isValidQuantity(
          Number(this.usesTargetQuantity ? item.targetQuantity : item.quantity),
          this.fractionalProducts[item.productId] ?? false,
        ),
    );
    if (badItem) {
      this.notification.error(
        this.stepFor(badItem) === 1
          ? 'Dla jednostki w sztukach ilość musi być liczbą całkowitą.'
          : 'Ilość może mieć najwyżej 3 miejsca po przecinku.',
      );
      return;
    }
    const payloadItems = this.items.map((item) => ({
      productId: item.productId,
      sourceLocationId: this.usesSource ? item.sourceLocationId : null,
      destinationLocationId: this.usesDestination ? item.destinationLocationId : null,
      quantity: this.usesTargetQuantity ? 0 : Number(item.quantity),
      targetQuantity: this.usesTargetQuantity ? Number(item.targetQuantity) : null,
    }));

    this.state.set({ status: 'saving', message: '' });
    this.service
      .complete({
        type: this.type,
        warehouseId: null,
        notes: this.notes.trim() || null,
        items: payloadItems,
      })
      .subscribe({
        next: () => {
          this.state.set({ status: 'idle', message: '' });
          this.notification.success('Dokument magazynowy zaksięgowany.');
          this.notes = '';
          this.items = [this.emptyItem()];
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.showError(error.error?.message ?? 'Nie udało się zaksięgować dokumentu.');
        },
      });
  }

  operationTypeLabel(type: string): string {
    return (
      {
        InternalReceipt: 'PW',
        InternalIssue: 'RW',
        InternalTransfer: 'MM',
        Correction: 'Korekta',
        InventoryCount: 'Inwentaryzacja',
      }[type] ?? type
    );
  }

  private emptyItem(): WarehouseOperationFormItem {
    return {
      productId: '',
      sourceLocationId: null,
      destinationLocationId: null,
      quantity: 1,
      targetQuantity: null,
    };
  }

  private showError(message: string): void {
    this.state.set({ status: 'error', message });
    this.notification.error(message);
  }
}
