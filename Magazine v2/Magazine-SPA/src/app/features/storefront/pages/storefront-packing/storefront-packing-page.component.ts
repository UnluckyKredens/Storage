import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { switchMap } from 'rxjs';
import { AccountService } from '../../../../core/auth/services/account.service';
import { TableNavigationComponent } from '../../../../shared/components/table-navigation-component/table-navigation-component.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { ConfirmDialogData } from '../../../../shared/models/ui/confirm-dialog-data.model';
import { NotificationService } from '../../../../shared/services/notification.service';
import { StorefrontPackingAllocation } from '../../../../shared/models/entities/storefront-packing-allocation.model';
import { StorefrontPackingOrder } from '../../../../shared/models/entities/storefront-packing-order.model';
import { StorefrontPoolOrder } from '../../../../shared/models/entities/storefront-pool-order.model';
import { StorefrontPackingService } from '../../services/storefront-packing.service';
import { formatPrintDate } from '../../../../shared/utils/print-format';
import { PrintService } from '../../../../shared/services/print.service';
import { onWarehouseChange } from '../../../../core/auth/on-warehouse-change';
import { ViewState } from '../../../../shared/models/state/view-state.model';

@Component({
  selector: 'app-storefront-packing-page',
  imports: [
    DatePipe,
    CurrencyPipe,
    DecimalPipe,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    TableNavigationComponent,
  ],
  templateUrl: './storefront-packing-page.component.html',
  styleUrls: ['../../../../shared/styles/management-page.scss', './storefront-packing-page.component.scss'],
})
export class StorefrontPackingPageComponent implements OnInit {
  private readonly service = inject(StorefrontPackingService);
  private readonly account = inject(AccountService);
  private readonly notification = inject(NotificationService);
  private readonly dialog = inject(MatDialog);
  private readonly print = inject(PrintService);

  readonly displayedColumns = ['number', 'customer', 'warehouse', 'createdOnUtc', 'items', 'totalValue', 'status', 'actions'];
  readonly orders = signal<StorefrontPackingOrder[]>([]);
  readonly pool = signal<StorefrontPoolOrder[]>([]);
  readonly poolColumns = ['number', 'customer', 'items', 'totalValue', 'actions'];
  readonly state = signal<ViewState>({ status: 'idle', message: '' });
  readonly processing = signal<string | null>(null);
  private initialized = false;

  constructor() {
    onWarehouseChange(this.account, () => {
      if (this.initialized) this.load();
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
        },
        error: (error: HttpErrorResponse) => {
          this.initialized = true;
          this.state.set({ status: 'error', message: error.error?.message ?? 'Nie udało się pobrać danych konta.' });
          this.notification.error(this.state().message);
        },
      });
  }

  get canPack(): boolean {
    return this.account.hasPermission('shipments.approve');
  }

  load(): void {
    this.state.set({ status: 'loading', message: '' });
    if (this.canPack) {
      this.service.getPool().subscribe({
        next: (pool) => this.pool.set(pool),
        error: () => {
          this.pool.set([]);
          this.notification.error('Nie udało się pobrać puli zamówień.');
        },
      });
    } else {
      this.pool.set([]);
    }
    this.service.getPackingOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.state.set({ status: 'idle', message: '' });
      },
      error: (error: HttpErrorResponse) => {
        this.state.set({ status: 'error', message: error.error?.message ?? 'Nie udało się pobrać zakupów do spakowania.' });
        this.notification.error(this.state().message);
      },
    });
  }

  claim(row: StorefrontPoolOrder): void {
    if (!this.canPack || this.processing()) return;
    this.processing.set(row.id);
    this.service.claim(row.id).subscribe({
      next: () => {
        this.processing.set(null);
        this.notification.success('Zamówienie przyjęte przez Twój magazyn. Towar został zarezerwowany.');
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.showActionError(error);
        this.load();
      },
    });
  }

  accept(row: StorefrontPackingOrder): void {
    if (!this.canPack || this.processing()) return;
    this.processing.set(row.id);
    this.service.accept(row.id).subscribe({
      next: () => {
        this.processing.set(null);
        this.notification.success('Zamówienie przyjęte do kompletacji.');
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.showActionError(error);
        this.load();
      },
    });
  }

  pack(row: StorefrontPackingOrder): void {
    if (!this.canPack || this.processing()) return;
    this.processing.set(row.id);
    this.service.pack(row.id).subscribe({
      next: () => {
        this.processing.set(null);
        this.notification.success('Zamówienie spakowane i zdjęte ze stanu.');
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.showActionError(error);
        this.load();
      },
    });
  }

  cancel(row: StorefrontPackingOrder): void {
    if (!this.canPack || this.processing()) return;
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
        width: '480px',
        data: {
          title: 'Anulowanie zamówienia',
          message: `Anulować zamówienie ${row.number}? Rezerwacja towaru zostanie zwolniona.`,
          confirmLabel: 'Anuluj zamówienie',
          cancelLabel: 'Zostaw',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.processing.set(row.id);
        this.service.cancel(row.id).subscribe({
          next: () => {
            this.processing.set(null);
            this.notification.success('Zamówienie zostało anulowane, rezerwacja zwolniona.');
            this.load();
          },
          error: (error: HttpErrorResponse) => {
            this.showActionError(error);
            this.load();
          },
        });
      });
  }

  printDocument(row: StorefrontPackingOrder): void {
    this.print.print({
      title: `Pakowanie ${row.number}`,
      heading: `Lista kompletacji ${row.number}`,
      meta: [
        ['Miejsce wystawienia', row.assignedWarehouseName],
        ['Data wystawienia', formatPrintDate(new Date())],
      ],
      parties: [
        { title: 'Magazyn', lines: [row.assignedWarehouseName] },
        { title: 'Klient', lines: [row.customerName, row.deliveryAddress, row.customerEmail] },
      ],
      columns: [
        { label: 'Lp.', width: '36px', align: 'center' },
        { label: 'Nazwa towaru' },
        { label: 'SKU' },
        { label: 'Ilość', align: 'right', width: '60px' },
        { label: 'Lokalizacje' },
      ],
      rows: row.items.map((item, index) => [index + 1, item.productName, item.sku, item.quantity, this.allocationLabel(item.allocations)]),
      signatures: [{ title: 'Spakował(a):', caption: 'Podpis osoby pakującej' }],
    });
  }

  allocationLabel(allocations: StorefrontPackingAllocation[]): string {
    return allocations.map((allocation) => `${allocation.locationCode}: ${allocation.quantity}`).join(', ');
  }

  private showActionError(error: HttpErrorResponse): void {
    this.processing.set(null);
    this.notification.error(error.error?.message ?? 'Nie udało się wykonać operacji.');
  }
}
