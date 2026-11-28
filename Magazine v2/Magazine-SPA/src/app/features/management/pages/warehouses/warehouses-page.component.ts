import { AfterViewInit, Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { EntityList, entityListPageImports } from '../../../../core/entity/entity-list';
import { AccountService } from '../../../../core/auth/services/account.service';
import { NotificationService } from '../../../../shared/services/notification.service';
import { Warehouse } from '../../../../shared/models/entities/warehouse.model';
import { WarehouseModalComponent } from '../../modals/warehouse/warehouse-modal.component';
import { WarehouseService } from '../../services/warehouse.service';

@Component({
  selector: 'app-warehouses-page',
  imports: entityListPageImports,
  templateUrl: './warehouses-page.component.html',
  styleUrl: '../../../../shared/styles/management-page.scss',
})
export class WarehousesPageComponent implements OnInit, AfterViewInit {
  private readonly account = inject(AccountService);
  readonly list = new EntityList<Warehouse>({
    service: inject(WarehouseService),
    modal: WarehouseModalComponent,
    dialog: inject(MatDialog),
    notification: inject(NotificationService),
    messages: {
      added: 'Magazyn dodany.',
      updated: 'Magazyn został zaktualizowany.',
      removed: 'Magazyn usunięty.',
      loadError: 'Nie udało się pobrać magazynów.',
    },
  });
  readonly displayedColumns = ['name', 'address', 'description', 'actions'];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  get canManage(): boolean {
    return this.account.hasPermission('warehouses.manage');
  }

  ngOnInit(): void {
    this.account.ensureLoaded();
    this.list.load();
  }

  ngAfterViewInit(): void {
    this.list.connect(this.sort, this.paginator);
  }
}
