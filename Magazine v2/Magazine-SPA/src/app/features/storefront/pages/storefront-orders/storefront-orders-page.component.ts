import { DatePipe, CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { switchMap } from 'rxjs';
import { AccountService } from '../../../../core/auth/services/account.service';
import { TableNavigationComponent } from '../../../../shared/components/table-navigation-component/table-navigation-component.component';
import { NotificationService } from '../../../../shared/services/notification.service';
import { StorefrontOrderHistory } from '../../../../shared/models/entities/storefront-order-history.model';
import { StorefrontPackingService } from '../../services/storefront-packing.service';
import { StorefrontOrderDetailsModalComponent } from '../../modals/storefront-order-details/storefront-order-details-modal.component';
import { StorefrontOrderShipModalComponent } from '../../modals/storefront-order-ship/storefront-order-ship-modal.component';
import { salesDocument } from './print-sales-document';
import { PrintService } from '../../../../shared/services/print.service';
import { onWarehouseChange } from '../../../../core/auth/on-warehouse-change';
import { ViewState } from '../../../../shared/models/state/view-state.model';

@Component({
  selector: 'app-storefront-orders-page',
  imports: [DatePipe, CurrencyPipe, FormsModule, MatButtonModule, MatProgressBarModule, MatTableModule, TableNavigationComponent],
  templateUrl: './storefront-orders-page.component.html',
  styleUrls: ['../../../../shared/styles/management-page.scss', './storefront-orders-page.component.scss'],
})
export class StorefrontOrdersPageComponent implements OnInit {
  private readonly service = inject(StorefrontPackingService);
  private readonly account = inject(AccountService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly print = inject(PrintService);

  readonly displayedColumns = ['number', 'customer', 'status', 'handling', 'carrier', 'totalValue', 'actions'];
  readonly statusOptions = [
    { value: null, label: 'Wszystkie' },
    { value: 1, label: 'Nowe' },
    { value: 2, label: 'Przyjęte do realizacji' },
    { value: 3, label: 'Spakowane' },
    { value: 5, label: 'Wysłane' },
    { value: 4, label: 'Anulowane' },
  ];
  readonly periods = [30, 90, 365];

  readonly orders = signal<StorefrontOrderHistory[]>([]);
  readonly state = signal<ViewState>({ status: 'idle', message: '' });
  status: number | null = null;
  days = 90;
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

  get canShip(): boolean {
    return this.account.hasPermission('shipments.approve');
  }

  load(): void {
    this.state.set({ status: 'loading', message: '' });
    this.service.getHistory(this.status, this.days).subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.state.set({ status: 'idle', message: '' });
      },
      error: (error: HttpErrorResponse) => {
        this.state.set({ status: 'error', message: error.error?.message ?? 'Nie udało się pobrać zamówień sklepu.' });
        this.notification.error(this.state().message);
      },
    });
  }

  details(row: StorefrontOrderHistory): void {
    this.dialog.open(StorefrontOrderDetailsModalComponent, {
      width: '760px',
      maxWidth: '96vw',
      data: { order: row },
    });
  }

  ship(row: StorefrontOrderHistory): void {
    this.dialog
      .open(StorefrontOrderShipModalComponent, {
        width: '480px',
        maxWidth: '96vw',
        data: { order: row },
      })
      .afterClosed()
      .subscribe((shipped) => {
        if (!shipped) return;
        this.notification.success('Zamówienie przekazane przewoźnikowi.');
        this.load();
      });
  }

  printDocument(row: StorefrontOrderHistory): void {
    this.print.print(salesDocument(row));
  }
}
