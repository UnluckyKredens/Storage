import { Component, inject, OnInit } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { administratorRoleId } from '../../../../core/auth/roles';
import { AccountService } from '../../../../core/auth/services/account.service';
import { NotificationService } from '../../../../shared/services/notification.service';
import { SelectOption } from '../../../../shared/models/master-data.models';
import { ShipmentPageData } from '../../models/shipments.models';
import { ShipmentModalComponent } from '../../modals/shipment/shipment-modal.component';
import { ShipmentService } from '../../services/shipment.service';
import { onWarehouseChange } from '../../../../core/auth/on-warehouse-change';

@Component({
  selector: 'app-shipments-container',
  imports: [MatBadgeModule, MatIconModule, RouterLink],
  templateUrl: './shipments-container.component.html',
  styleUrl: './shipments-container.component.scss',
})
export class ShipmentsContainerComponent implements OnInit {
  private readonly account = inject(AccountService);
  private readonly service = inject(ShipmentService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  private initialized = false;
  constructor() {
    onWarehouseChange(this.account, () => {
      if (this.initialized) {
        this.pageData = null;
        this.openingMode = null;
        this.loadContext();
      }
    });
  }
  pendingCount = 0;
  pageData: ShipmentPageData | null = null;
  openingMode: 'create' | 'request' | null = null;

  readonly sections = [
    {
      path: 'all',
      label: 'Wszystkie wysyłki',
      description: 'Rejestr ruchu między magazynami',
      icon: 'format_list_bulleted',
      permission: 'shipments.read',
    },
    {
      path: 'pending',
      label: 'Oczekujące',
      description: 'Decyzje kierownika i kontrola dostępności',
      icon: 'pending_actions',
      permission: 'shipments.read',
      badge: true,
    },
    {
      path: 'ready',
      label: 'Pakowanie i wysyłka',
      description: 'Spakuj, wyślij, WZ i etykiety',
      icon: 'task_alt',
      permission: 'shipments.read',
    },
  ];

  ngOnInit(): void {
    this.account.ensureLoaded();
    this.initialized = true;
    this.loadContext();
  }

  private loadContext(): void {
    this.service.getPageData().subscribe({
      next: (data) => {
        this.pageData = data;
      },
      error: () => {
        this.pageData = null;
        this.notification.error('Nie udało się pobrać danych do wysyłki.');
      },
    });
    this.service.getAll().subscribe({
      next: (shipments) => {
        this.pendingCount = shipments.filter(
          (shipment) => shipment.status === 'Oczekuje na akceptację',
        ).length;
      },
      error: () => this.notification.error('Nie udało się pobrać liczby oczekujących wysyłek.'),
    });
  }

  canSee(permission: string): boolean {
    return (
      this.account.user()?.roleId === administratorRoleId ||
      this.account.permissionCodes().includes(permission)
    );
  }

  canCreate(): boolean {
    return this.canSee('shipments.create');
  }

  add(): void {
    if (this.openingMode) return;
    this.openModal('create', 'Wysyłka została utworzona.');
  }

  requestShipment(): void {
    if (this.openingMode) return;
    this.openModal('request', 'Prośba o wysyłkę została wysłana.');
  }

  private get destinationOptions(): SelectOption[] {
    return (
      this.pageData?.destinationWarehouses.map((warehouse) => ({
        value: warehouse.id,
        label: warehouse.name,
      })) ?? []
    );
  }

  private openModal(mode: 'create' | 'request', successMessage: string): void {
    if (!this.canCreate()) {
      this.notification.error('Brak uprawnień do tworzenia wysyłek.');
      return;
    }
    if (!this.pageData) {
      this.openingMode = mode;
      this.service.getPageData().subscribe({
        next: (data) => {
          this.pageData = data;
          this.openingMode = null;
          this.openModal(mode, successMessage);
        },
        error: () => {
          this.openingMode = null;
          this.notification.error('Nie udało się pobrać danych do wysyłki.');
        },
      });
      return;
    }

    this.dialog
      .open(ShipmentModalComponent, {
        width: '820px',
        maxWidth: '96vw',
        data: {
          sourceWarehouseName: this.pageData.sourceWarehouse.name,
          destinations: this.destinationOptions,
          availableProducts: this.pageData.availableProducts,
          mode,
        },
      })
      .afterClosed()
      .subscribe((created) => {
        if (!created) return;
        this.notification.success(successMessage);
        this.refreshPendingCount();
      });
  }

  private refreshPendingCount(): void {
    this.service.getAll().subscribe({
      next: (shipments) => {
        this.pendingCount = shipments.filter(
          (shipment) => shipment.status === 'Oczekuje na akceptację',
        ).length;
      },
      error: () => this.notification.error('Nie udało się pobrać liczby oczekujących wysyłek.'),
    });
  }
}
