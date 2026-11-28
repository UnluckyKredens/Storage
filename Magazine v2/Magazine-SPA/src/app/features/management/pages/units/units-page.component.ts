import { AfterViewInit, Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { EntityList, entityListPageImports } from '../../../../core/entity/entity-list';
import { AccountService } from '../../../../core/auth/services/account.service';
import { NotificationService } from '../../../../shared/services/notification.service';
import { UnitOfMeasure } from '../../../../shared/models/entities/unit-of-measure.model';
import { UnitModalComponent } from '../../modals/unit/unit-modal.component';
import { UnitService } from '../../services/unit.service';

@Component({
  selector: 'app-units-page',
  imports: entityListPageImports,
  templateUrl: './units-page.component.html',
  styleUrl: '../../../../shared/styles/management-page.scss',
})
export class UnitsPageComponent implements OnInit, AfterViewInit {
  private readonly account = inject(AccountService);
  readonly list = new EntityList<UnitOfMeasure>({
    service: inject(UnitService),
    modal: UnitModalComponent,
    dialog: inject(MatDialog),
    notification: inject(NotificationService),
    messages: {
      added: 'Jednostka miary dodana.',
      updated: 'Jednostka miary została zaktualizowana.',
      removed: 'Jednostka miary usunięta.',
      loadError: 'Nie udało się pobrać jednostek miary.',
    },
  });
  readonly displayedColumns = ['name', 'symbol', 'actions'];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  get canManage(): boolean {
    return this.account.hasPermission('dictionaries.manage');
  }

  ngOnInit(): void {
    this.account.ensureLoaded();
    this.list.load();
  }

  ngAfterViewInit(): void {
    this.list.connect(this.sort, this.paginator);
  }
}
