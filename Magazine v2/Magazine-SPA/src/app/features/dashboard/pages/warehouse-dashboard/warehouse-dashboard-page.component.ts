import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { catchError, finalize, of, switchMap } from 'rxjs';
import { AccountService } from '../../../../core/auth/services/account.service';
import { TableNavigationComponent } from '../../../../shared/components/table-navigation-component/table-navigation-component.component';
import { NotificationService } from '../../../../shared/services/notification.service';
import { PurchaseOrderService } from '../../../purchase-orders/services/purchase-order.service';
import { ReplenishmentOrderModalComponent } from '../../components/replenishment-order-modal/replenishment-order-modal.component';
import { ProductSalesStatsComponent } from '../../components/product-sales-stats/product-sales-stats.component';
import { WarehouseFlowStatsComponent } from '../../components/warehouse-flow-stats/warehouse-flow-stats.component';
import { WarehouseDashboard } from '../../../../shared/models/responses/warehouse-dashboard.response';
import { WarehouseDashboardService } from '../../services/warehouse-dashboard.service';
import { onWarehouseChange } from '../../../../core/auth/on-warehouse-change';
import { ViewState } from '../../../../shared/models/state/view-state.model';

@Component({
  selector: 'app-warehouse-dashboard-page',
  imports: [
    DecimalPipe,
    MatButtonModule,
    MatProgressBarModule,
    MatTableModule,
    ProductSalesStatsComponent,
    TableNavigationComponent,
    WarehouseFlowStatsComponent,
  ],
  templateUrl: './warehouse-dashboard-page.component.html',
  styleUrls: ['../../../../shared/styles/management-page.scss', './warehouse-dashboard-page.component.scss'],
})
export class WarehouseDashboardPageComponent implements OnInit {
  private readonly service = inject(WarehouseDashboardService);
  private readonly account = inject(AccountService);
  private readonly notification = inject(NotificationService);
  private readonly dialog = inject(MatDialog);
  private readonly purchaseOrders = inject(PurchaseOrderService);
  readonly opening = signal(false);

  readonly alertColumns = ['warehouseName', 'productName', 'availableQuantity', 'thresholds', 'message'];
  readonly dashboard = signal<WarehouseDashboard | null>(null);
  readonly state = signal<ViewState>({ status: 'idle', message: '' });
  private initialized = false;

  constructor() {
    onWarehouseChange(this.account, () => {
      if (this.initialized) this.load();
    });
  }

  get canSeeFlow(): boolean {
    return this.account.hasPermission('shipments.approve');
  }

  get canOrder(): boolean {
    return this.account.hasPermission('purchase-orders.create') || this.account.hasPermission('shipments.create');
  }

  createReplenishmentOrder(): void {
    const dashboard = this.dashboard();
    if (!dashboard || this.opening()) return;
    this.opening.set(true);
    this.purchaseOrders
      .getPageData()
      .pipe(finalize(() => this.opening.set(false)))
      .subscribe({
        next: (pageData) => {
          const alerts = dashboard.alerts.filter((alert) => alert.warehouseId === pageData.warehouse.id);
          const hubName = pageData.hubWarehouseName;
          const mode = pageData.warehouse.isHub || !hubName ? 'purchase' : 'request';
          if (mode === 'purchase' && pageData.suppliers.length === 0) {
            this.notification.error('Brak dostawców. Dodaj kontrahenta typu Dostawca.');
            return;
          }
          const backorders = dashboard.backorders.filter((item) => item.warehouseId === pageData.warehouse.id);
          if (alerts.length === 0 && backorders.length === 0) {
            this.notification.error('Brak alertów w aktywnym magazynie.');
            return;
          }
          this.dialog
            .open(ReplenishmentOrderModalComponent, {
              width: '820px',
              maxWidth: '96vw',
              data: { mode, hubName, pageData, alerts, backorders },
            })
            .afterClosed()
            .subscribe((created) => {
              if (!created) return;
              this.notification.success(mode === 'request' ? 'Prośba o wysyłkę została złożona.' : 'Zamówienie zostało utworzone.');
            });
        },
        error: (error: HttpErrorResponse) => this.notification.error(error.error?.message ?? 'Nie udało się pobrać danych zamówienia.'),
      });
  }

  ngOnInit(): void {
    this.state.set({ status: 'loading', message: '' });
    this.account
      .load()
      .pipe(
        switchMap(() => this.account.loadPermissions()),
        switchMap(() =>
          this.account.isAdministrator()
            ? this.account.loadWarehouses().pipe(
                catchError(() => {
                  this.notification.error('Nie udało się pobrać listy magazynów.');
                  return of([]);
                }),
              )
            : of([]),
        ),
        switchMap(() => this.service.get()),
      )
      .subscribe({
        next: (dashboard) => {
          this.initialized = true;
          this.showDashboard(dashboard);
        },
        error: (error: HttpErrorResponse) => {
          this.initialized = true;
          this.showError(error);
        },
      });
  }

  load(): void {
    this.state.set({ status: 'loading', message: '' });
    this.service.get().subscribe({
      next: (dashboard) => this.showDashboard(dashboard),
      error: (error: HttpErrorResponse) => this.showError(error),
    });
  }

  private showDashboard(dashboard: WarehouseDashboard): void {
    this.dashboard.set(dashboard);
    this.state.set({ status: 'idle', message: '' });
  }

  private showError(error: HttpErrorResponse): void {
    this.state.set({ status: 'error', message: error.error?.message ?? 'Nie udało się pobrać dashboardu.' });
    this.notification.error(this.state().message);
  }
}
