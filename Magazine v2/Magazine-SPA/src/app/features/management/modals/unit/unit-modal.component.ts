import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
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
import { UnitOfMeasure } from '../../../../shared/models/entities/unit-of-measure.model';
import { UnitService } from '../../services/unit.service';

@Component({
  selector: 'app-unit-modal',
  imports: [
    FormsModule,
    MatCheckboxModule,
    MatDialogModule,
    DialogHeaderComponent,
    CloseDialogActionsComponent,
    DeleteDialogBodyComponent,
    FormDialogActionsComponent,
    FormInputComponent,
  ],
  templateUrl: './unit-modal.component.html',
  styleUrl: '../../../../shared/styles/management-modal.scss',
})
export class UnitModalComponent {
  readonly data = inject<EntityDialogData<UnitOfMeasure>>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<UnitModalComponent, boolean>);
  private readonly notification = inject(NotificationService);
  state: ViewState = { status: 'idle', message: '' };
  private readonly service = inject(UnitService);

  form = {
    name: String(this.data.row?.name ?? ''),
    symbol: String(this.data.row?.symbol ?? ''),
    allowsFraction: this.data.row?.allowsFraction ?? false,
  };

  readonly title = dialogTitle(this.data, {
    details: 'Szczegóły jednostki miary',
    delete: 'Usuń jednostkę miary',
    edit: 'Edytuj jednostkę miary',
    add: 'Dodaj jednostkę miary',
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
