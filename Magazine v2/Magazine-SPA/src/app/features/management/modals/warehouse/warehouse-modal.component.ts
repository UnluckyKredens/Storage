import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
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
import { AccountService } from '../../../../core/auth/services/account.service';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { FormTextareaComponent } from '../../../../shared/components/form-textarea/form-textarea.component';
import { Warehouse } from '../../../../shared/models/entities/warehouse.model';
import { WarehouseService } from '../../services/warehouse.service';

@Component({
  selector: 'app-warehouse-modal',
  imports: [
    FormsModule,
    MatDialogModule,
    DialogHeaderComponent,
    CloseDialogActionsComponent,
    DeleteDialogBodyComponent,
    FormDialogActionsComponent,
    FormInputComponent,
    FormTextareaComponent,
    MatCheckboxModule,
  ],
  templateUrl: './warehouse-modal.component.html',
  styleUrl: '../../../../shared/styles/management-modal.scss',
})
export class WarehouseModalComponent {
  readonly data = inject<EntityDialogData<Warehouse>>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<WarehouseModalComponent, boolean>);
  private readonly notification = inject(NotificationService);
  state: ViewState = { status: 'idle', message: '' };
  private readonly service = inject(WarehouseService);

  form = {
    name: String(this.data.row?.name ?? ''),
    address: String(this.data.row?.address ?? ''),
    taxNumber: String(this.data.row?.taxNumber ?? ''),
    description: String(this.data.row?.description ?? ''),
    isHub: Boolean(this.data.row?.isHub),
  };
  readonly isAdministrator = inject(AccountService).isAdministrator();

  readonly title = dialogTitle(this.data, {
    details: 'Szczegóły magazynu',
    delete: 'Usuń magazyn',
    edit: 'Edytuj magazyn',
    add: 'Dodaj magazyn',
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
}
