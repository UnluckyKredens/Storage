import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { DialogHeaderComponent } from '../../../../shared/components/dialog-header/dialog-header.component';
import { CloseDialogActionsComponent } from '../../../../shared/components/close-dialog-actions/close-dialog-actions.component';
import { DeleteDialogBodyComponent } from '../../../../shared/components/delete-dialog-body/delete-dialog-body.component';
import { FormDialogActionsComponent } from '../../../../shared/components/form-dialog-actions/form-dialog-actions.component';
import { dialogTitle, displayValue } from '../../../../core/entity/entity-dialog';
import { NotificationService } from '../../../../shared/services/notification.service';
import { EntityDialogData } from '../../../../shared/models/ui/entity-dialog-data.model';
import { ViewState } from '../../../../shared/models/state/view-state.model';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { FormSelectComponent } from '../../../../shared/components/form-select/form-select.component';
import { Role } from '../../../../shared/models/entities/role.model';
import { SelectOption } from '../../../../shared/models/ui/select-option.model';
import { RoleService } from '../../services/role.service';

@Component({
  selector: 'app-role-modal',
  imports: [
    FormsModule,
    MatDialogModule,
    DialogHeaderComponent,
    CloseDialogActionsComponent,
    DeleteDialogBodyComponent,
    FormDialogActionsComponent,
    FormInputComponent,
    FormSelectComponent,
  ],
  templateUrl: './role-modal.component.html',
  styleUrl: '../../../../shared/styles/management-modal.scss',
})
export class RoleModalComponent implements OnInit {
  readonly data = inject<EntityDialogData<Role>>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<RoleModalComponent, boolean>);
  private readonly notification = inject(NotificationService);
  state: ViewState = { status: 'idle', message: '' };
  private readonly service = inject(RoleService);

  form = {
    name: String(this.data.row?.name ?? ''),
    permissionCodes: Array.isArray(this.data.row?.permissionCodes) ? this.data.row.permissionCodes.map(String) : [],
  };
  permissions: SelectOption[] = [];

  permissionNames: Record<string, string> = {};

  get detailPermissions(): string {
    if (this.data.row?.hasAllPermissions) return 'Wszystkie';
    const codes: string[] = this.data.row?.permissionCodes ?? [];
    return codes.map((code) => this.permissionNames[code] ?? code).join(', ') || '—';
  }

  readonly title = dialogTitle(this.data, {
    details: 'Szczegóły roli',
    delete: 'Usuń rolę',
    edit: 'Edytuj rolę',
    add: 'Dodaj rolę',
  });

  save(): void {
    this.state = { status: 'saving', message: '' };
    this.service.save(this.data.row, this.form).subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: HttpErrorResponse) => {
        this.state = { status: 'error', message: error.error?.message ?? 'Nie udało się zapisać danych.' };
        this.notification.error(this.state.message);
      },
    });
  }

  display(value: unknown): string {
    return displayValue(value);
  }

  ngOnInit(): void {
    if (this.data.mode === 'details') {
      this.service.getPermissionNames().subscribe({
        next: (names) => (this.permissionNames = names),
        error: () => this.notification.error('Nie udało się pobrać nazw uprawnień.'),
      });
    }
    if (this.data.mode !== 'form') return;
    this.service.getFormOptions().subscribe({
      next: (permissions) => (this.permissions = permissions),
      error: () => this.notification.error('Nie udało się pobrać uprawnień.'),
    });
  }

  get nameDisabled(): boolean {
    return !!this.data.row?.isSystem;
  }

  get permissionsDisabled(): boolean {
    return !!this.data.row?.hasAllPermissions;
  }
}
