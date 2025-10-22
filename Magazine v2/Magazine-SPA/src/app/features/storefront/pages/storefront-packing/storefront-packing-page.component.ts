import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { finalize, forkJoin, Observable } from 'rxjs';
import { AccountService } from '../../../../core/auth/services/account.service';
import { TableNavigationComponent } from '../../../../shared/components/table-navigation-component/table-navigation-component.component';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { NotificationService } from '../../../../shared/services/notification.service';
import {
  StorefrontPackingAllocation,
  StorefrontPackingOrder,
  StorefrontPoolOrder,
} from '../../models/storefront.models';
import { StorefrontPackingService } from '../../services/storefront-packing.service';
import { formatPrintDate, printDocument } from '../../../../shared/print/print-document';
import { onWarehouseChange } from '../../../../core/auth/on-warehouse-change';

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
  styleUrls: [
    '../../../../shared/styles/management-page.scss',
    './storefront-packing-page.component.scss',
  ],
})
export class StorefrontPackingPageComponent implements OnInit {
  private readonly service = inject(StorefrontPackingService);
  private readonly account = inject(AccountService);
  private readonly notification = inject(NotificationService);
  private readonly dialog = inject(MatDialog);

  readonly displayedColumns = [
    'number',
    'customer',
    'warehouse',
    'createdOnUtc',
    'items',
    'totalValue',
    'status',
    'actions',
  ];
  readonly orders = signal<StorefrontPackingOrder[]>([]);
  readonly pool = signal<StorefrontPoolOrder[]>([]);
  readonly poolColumns = ['number', 'customer', 'items', 'totalValue', 'actions'];
  readonly loading = signal(false);
  readonly processing = signal<string | null>(null);
  private initialized = false;

  constructor() {
    onWarehouseChange(this.account, () => {
      if (this.initialized) this.load();
    });
  }

  ngOnInit(): void {
    this.loading.set(true);
    forkJoin([this.account.load(), this.account.loadPermissions()]).subscribe({
      next: () => {
        this.initialized = true;
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.initialized = true;
        this.loading.set(false);
        this.notification.error(error.error?.message ?? 'Nie udało się pobrać danych konta.');
      },
    });
  }

  get canPack(): boolean {
    return this.account.hasPermission('shipments.approve');
  }

  load(): void {
    this.loading.set(true);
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
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.notification.error(
          error.error?.message ?? 'Nie udało się pobrać zakupów do spakowania.',
        );
      },
    });
  }

  claim(row: StorefrontPoolOrder): void {
    if (!this.canPack || this.processing()) return;
    this.runAction(
      row.id,
      this.service.claim(row.id),
      'Twój magazyn przejął zamówienie. Towar został zarezerwowany.',
    );
  }

  accept(row: StorefrontPackingOrder): void {
    if (!this.canPack || this.processing()) return;
    this.runAction(row.id, this.service.accept(row.id), 'Zamówienie przyjęte do kompletacji.');
  }

  pack(row: StorefrontPackingOrder): void {
    if (!this.canPack || this.processing()) return;
    this.runAction(row.id, this.service.pack(row.id), 'Zamówienie spakowane i zdjęte ze stanu.');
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
        this.runAction(
          row.id,
          this.service.cancel(row.id),
          'Zamówienie zostało anulowane, rezerwacja zwolniona.',
        );
      });
  }

  printDocument(row: StorefrontPackingOrder): void {
    printDocument({
      title: `Pakowanie ${row.number}`,
      heading: `Lista kompletacji ${row.number}`,
      meta: [
        ['Miejsce wystawienia', row.assignedWarehouseName],
        ['Data wystawienia', formatPrintDate(new Date())],
      ],
      parties: [
        { title: 'Magazyn', lines: [row.assignedWarehouseName] },
        { title: 'Klient', lines: [row.name, row.deliveryAddress, row.email] },
      ],
      columns: [
        { label: 'Lp.', width: '36px', align: 'center' },
        { label: 'Nazwa towaru' },
        { label: 'SKU' },
        { label: 'Ilość', align: 'right', width: '60px' },
        { label: 'Lokalizacje' },
      ],
      rows: row.items.map((item, index) => [
        index + 1,
        item.productName,
        item.sku,
        item.quantity,
        this.allocationLabel(item.allocations),
      ]),
      signatures: [{ title: 'Spakował(a):', caption: 'Podpis osoby pakującej' }],
    });
  }

  allocationLabel(allocations: StorefrontPackingAllocation[]): string {
    return allocations
      .map((allocation) => `${allocation.locationCode}: ${allocation.quantity}`)
      .join(', ');
  }

  private runAction(id: string, request: Observable<void>, message: string): void {
    this.processing.set(id);
    request.pipe(finalize(() => this.processing.set(null))).subscribe({
      next: () => {
        this.notification.success(message);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.notification.error(error.error?.message ?? 'Nie udało się wykonać operacji.');
        this.load();
      },
    });
  }
}
