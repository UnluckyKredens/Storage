import { AfterViewInit, Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { EntityList, entityListPageImports } from '../../../../core/entity/entity-list';
import { AccountService } from '../../../../core/auth/services/account.service';
import { onWarehouseChange } from '../../../../core/auth/on-warehouse-change';
import { NotificationService } from '../../../../shared/services/notification.service';
import { User } from '../../../../shared/models/entities/user.model';
import { UserModalComponent } from '../../modals/user/user-modal.component';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-users-page',
  imports: entityListPageImports,
  templateUrl: './users-page.component.html',
  styleUrl: '../../../../shared/styles/management-page.scss',
})
export class UsersPageComponent implements OnInit, AfterViewInit {
  private readonly account = inject(AccountService);
  readonly list = new EntityList<User>({
    service: inject(UserService),
    modal: UserModalComponent,
    dialog: inject(MatDialog),
    notification: inject(NotificationService),
    messages: {
      added: 'Użytkownik dodany.',
      updated: 'Użytkownik został zaktualizowany.',
      removed: 'Użytkownik usunięty.',
      loadError: 'Nie udało się pobrać użytkowników.',
    },
  });
  readonly displayedColumns = ['login', 'firstName', 'lastName', 'email', 'roleName', 'warehouseName', 'actions'];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor() {
    onWarehouseChange(this.account, () => this.list.load());
  }

  get canManage(): boolean {
    return this.account.hasPermission('users.manage');
  }

  ngOnInit(): void {
    this.account.ensureLoaded();
    this.list.load();
  }

  ngAfterViewInit(): void {
    this.list.connect(this.sort, this.paginator);
  }
}
