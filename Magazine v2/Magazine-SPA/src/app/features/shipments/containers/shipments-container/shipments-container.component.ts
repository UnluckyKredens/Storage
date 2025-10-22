import { Component, inject, OnInit } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AccountService } from '../../../../core/auth/services/account.service';
import { NotificationService } from '../../../../shared/services/notification.service';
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
        this.openingMode = null;
        this.refreshPendingCount();
      }
    });
  }
  pendingCount = 0;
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
      description: 'Spakuj, wyślij, MM i etykiety',
      icon: 'task_alt',
      permission: 'shipments.read',
    },
  ];

  ngOnInit(): void {
    this.account.ensureLoaded();
    this.initialized = true;
    this.refreshPendingCount();
  }

  canSee(permission: string): boolean {
    return this.account.hasPermission(permission);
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

  private openModal(mode: 'create' | 'request', successMessage: string): void {
    if (!this.canCreate()) {
      this.notification.error('Brak uprawnień do tworzenia wysyłek.');
      return;
    }
    this.openingMode = mode;
    this.service.getPageData().subscribe({
      next: (data) => {
        this.openingMode = null;
        if (data.sourceWarehouse.id === this.account.activeWarehouseId() && this.canCreate()) {
          this.showModal(mode, successMessage, data);
        }
      },
      error: () => {
        this.openingMode = null;
        this.notification.error('Nie udało się pobrać danych do wysyłki.');
      },
    });
  }

  private showModal(
    mode: 'create' | 'request',
    successMessage: string,
    data: ShipmentPageData,
  ): void {
    this.dialog
      .open(ShipmentModalComponent, {
        width: '820px',
        maxWidth: '96vw',
        data: {
          sourceWarehouseName: data.sourceWarehouse.name,
          destinations: data.destinationWarehouses.map(({ id, name }) => ({
            value: id,
            label: name,
          })),
          availableProducts: data.availableProducts,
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
    this.service.getPending().subscribe({
      next: (shipments) => {
        this.pendingCount = shipments.length;
      },
      error: () => this.notification.error('Nie udało się pobrać liczby oczekujących wysyłek.'),
    });
  }
}
