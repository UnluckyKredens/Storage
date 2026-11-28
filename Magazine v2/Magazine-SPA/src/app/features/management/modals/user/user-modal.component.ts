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
import { User } from '../../../../shared/models/entities/user.model';
import { SelectOption } from '../../../../shared/models/ui/select-option.model';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-user-modal',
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
  templateUrl: './user-modal.component.html',
  styleUrl: '../../../../shared/styles/management-modal.scss',
})
export class UserModalComponent implements OnInit {
  readonly data = inject<EntityDialogData<User>>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<UserModalComponent, boolean>);
  private readonly notification = inject(NotificationService);
  state: ViewState = { status: 'idle', message: '' };
  private readonly service = inject(UserService);

  form = {
    login: String(this.data.row?.login ?? ''),
    firstName: String(this.data.row?.firstName ?? ''),
    lastName: String(this.data.row?.lastName ?? ''),
    email: String(this.data.row?.email ?? ''),
    password: '',
    roleId: String(this.data.row?.roleId ?? ''),
    warehouseId: this.data.row?.warehouseId ?? null,
  };
  roles: SelectOption[] = [];
  administratorRoleIds: string[] = [];
  warehouses: SelectOption[] = [];

  readonly title = dialogTitle(this.data, {
    details: 'Szczegóły użytkownika',
    delete: 'Usuń użytkownika',
    edit: 'Edytuj użytkownika',
    add: 'Dodaj użytkownika',
  });

  save(): void {
    this.state = { status: 'saving', message: '' };
    this.service.save(this.data.row?.id ?? null, this.form).subscribe({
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
    if (this.data.mode !== 'form') return;
    this.service.getFormOptions().subscribe({
      next: (options) => {
        this.roles = options.roles;
        this.warehouses = options.warehouses;
        this.administratorRoleIds = options.administratorRoleIds;
      },
      error: () => this.notification.error('Nie udało się pobrać ról i magazynów.'),
    });
  }

  get warehouseRequired(): boolean {
    return !this.administratorRoleIds.includes(this.form.roleId);
  }

  roleChanged(): void {
    if (!this.warehouseRequired) this.form.warehouseId = null;
  }
}
