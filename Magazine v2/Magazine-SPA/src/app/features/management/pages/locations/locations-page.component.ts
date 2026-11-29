import { AfterViewInit, Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { EntityList, entityListPageImports } from '../../../../core/entity/entity-list';
import { AccountService } from '../../../../core/auth/services/account.service';
import { onWarehouseChange } from '../../../../core/auth/on-warehouse-change';
import { NotificationService } from '../../../../shared/services/notification.service';
import { Location } from '../../../../shared/models/entities/location.model';
import { LocationModalComponent } from '../../modals/location/location-modal.component';
import { LocationService } from '../../services/location.service';

@Component({
  selector: 'app-locations-page',
  imports: entityListPageImports,
  templateUrl: './locations-page.component.html',
  styleUrl: '../../../../shared/styles/management-page.scss',
})
export class LocationsPageComponent implements OnInit, AfterViewInit {
  private readonly account = inject(AccountService);
  readonly list = new EntityList<Location>({
    service: inject(LocationService),
    modal: LocationModalComponent,
    dialog: inject(MatDialog),
    notification: inject(NotificationService),
    messages: {
      added: 'Lokalizacja dodana.',
      updated: 'Lokalizacja została zaktualizowana.',
      removed: 'Lokalizacja usunięta.',
      loadError: 'Nie udało się pobrać lokalizacji.',
    },
  });
  readonly displayedColumns = ['locationCode', 'warehouseName', 'description', 'actions'];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor() {
    onWarehouseChange(this.account, () => this.list.load());
  }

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
