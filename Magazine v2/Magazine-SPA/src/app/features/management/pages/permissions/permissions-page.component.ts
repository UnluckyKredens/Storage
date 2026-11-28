import { AfterViewInit, Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { EntityList, entityListPageImports } from '../../../../core/entity/entity-list';
import { AccountService } from '../../../../core/auth/services/account.service';
import { NotificationService } from '../../../../shared/services/notification.service';
import { Permission } from '../../../../shared/models/entities/permission.model';
import { PermissionModalComponent } from '../../modals/permission/permission-modal.component';
import { PermissionService } from '../../services/permission.service';

@Component({
  selector: 'app-permissions-page',
  imports: entityListPageImports,
  templateUrl: './permissions-page.component.html',
  styleUrl: '../../../../shared/styles/management-page.scss',
})
export class PermissionsPageComponent implements OnInit, AfterViewInit {
  private readonly account = inject(AccountService);
  readonly list = new EntityList<Permission>({
    service: inject(PermissionService),
    modal: PermissionModalComponent,
    dialog: inject(MatDialog),
    notification: inject(NotificationService),
    messages: {
      added: 'Uprawnienie dodane.',
      updated: 'Uprawnienie zostało zaktualizowane.',
      removed: 'Uprawnienie usunięte.',
      loadError: 'Nie udało się pobrać uprawnień.',
    },
  });
  readonly displayedColumns = ['code', 'name', 'description', 'actions'];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  get canManage(): boolean {
    return this.account.hasPermission('roles.manage');
  }

  ngOnInit(): void {
    this.account.ensureLoaded();
    this.list.load();
  }

  ngAfterViewInit(): void {
    this.list.connect(this.sort, this.paginator);
  }

  canEdit(row: Permission): boolean {
    return this.canManage && !row.isSystem;
  }

  canDelete(row: Permission): boolean {
    return this.canManage && !row.isSystem;
  }
}
