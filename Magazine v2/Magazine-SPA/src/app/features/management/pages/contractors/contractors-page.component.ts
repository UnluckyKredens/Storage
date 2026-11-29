import { AfterViewInit, Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { EntityList, entityListPageImports } from '../../../../core/entity/entity-list';
import { AccountService } from '../../../../core/auth/services/account.service';
import { NotificationService } from '../../../../shared/services/notification.service';
import { Contractor } from '../../../../shared/models/entities/contractor.model';
import { ContractorModalComponent } from '../../modals/contractor/contractor-modal.component';
import { ContractorService } from '../../services/contractor.service';

@Component({
  selector: 'app-contractors-page',
  imports: entityListPageImports,
  templateUrl: './contractors-page.component.html',
  styleUrl: '../../../../shared/styles/management-page.scss',
})
export class ContractorsPageComponent implements OnInit, AfterViewInit {
  private readonly account = inject(AccountService);
  readonly list = new EntityList<Contractor>({
    service: inject(ContractorService),
    modal: ContractorModalComponent,
    dialog: inject(MatDialog),
    notification: inject(NotificationService),
    messages: {
      added: 'Kontrahent dodany.',
      updated: 'Kontrahent został zaktualizowany.',
      removed: 'Kontrahent usunięty.',
      loadError: 'Nie udało się pobrać kontrahentów.',
    },
  });
  readonly displayedColumns = ['name', 'taxNumber', 'type', 'email', 'phone', 'actions'];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  get canManage(): boolean {
    return this.account.hasPermission('contractors.manage');
  }

  ngOnInit(): void {
    this.account.ensureLoaded();
    this.list.load();
  }

  ngAfterViewInit(): void {
    this.list.connect(this.sort, this.paginator);
  }

  typeLabel(type: number): string {
    if (type === 1) return 'Dostawca';
    if (type === 2) return 'Odbiorca';
    return 'Oba';
  }
}
