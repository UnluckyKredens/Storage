import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { EntityList, entityListPageImports } from '../../../../core/entity/entity-list';
import { AccountService } from '../../../../core/auth/services/account.service';
import { NotificationService } from '../../../../shared/services/notification.service';
import { Role } from '../../../../shared/models/entities/role.model';
import { RoleModalComponent } from '../../modals/role/role-modal.component';
import { RoleService } from '../../services/role.service';

@Component({
  selector: 'app-roles-page',
  imports: entityListPageImports,
  templateUrl: './roles-page.component.html',
  styleUrl: '../../../../shared/styles/management-page.scss',
})
export class RolesPageComponent implements OnInit, AfterViewInit {
  private readonly account = inject(AccountService);
  private readonly roleService = inject(RoleService);
  private readonly notification = inject(NotificationService);
  permissionNames: Record<string, string> = {};
  readonly list = new EntityList<Role>({
    service: this.roleService,
    modal: RoleModalComponent,
    dialog: inject(MatDialog),
    notification: this.notification,
    messages: {
      added: 'Rola dodana.',
      updated: 'Rola została zaktualizowana.',
      removed: 'Rola usunięta.',
      loadError: 'Nie udało się pobrać ról.',
    },
  });
  readonly displayedColumns = ['name', 'permissionCodes', 'actions'];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  get canManage(): boolean {
    return this.account.hasPermission('roles.manage');
  }

  ngOnInit(): void {
    this.account.ensureLoaded();
    this.roleService.getPermissionNames().subscribe({
      next: (names) => (this.permissionNames = names),
      error: (error: HttpErrorResponse) => this.notification.error(error.error?.message ?? 'Nie udało się pobrać nazw uprawnień.'),
    });
    this.list.load();
  }

  ngAfterViewInit(): void {
    this.list.connect(this.sort, this.paginator);
  }

  permissionLabels(row: Role): string {
    if (row.hasAllPermissions) return 'Wszystkie';
    return row.permissionCodes.map((code) => this.permissionNames[code] ?? code).join(', ') || 'Brak';
  }

  canEdit(row: Role): boolean {
    return this.canManage && !row.hasAllPermissions;
  }

  canDelete(row: Role): boolean {
    return this.canManage && !row.isSystem;
  }
}
