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
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { FormSelectComponent } from '../../../../shared/components/form-select/form-select.component';
import { FormSelectOption } from '../../../../shared/models/ui/form-select-option.model';
import { FormTextareaComponent } from '../../../../shared/components/form-textarea/form-textarea.component';
import { Contractor } from '../../../../shared/models/entities/contractor.model';
import { ContractorService } from '../../services/contractor.service';

@Component({
  selector: 'app-contractor-modal',
  imports: [
    FormsModule,
    MatDialogModule,
    DialogHeaderComponent,
    CloseDialogActionsComponent,
    DeleteDialogBodyComponent,
    FormDialogActionsComponent,
    FormInputComponent,
    FormSelectComponent,
    FormTextareaComponent,
  ],
  templateUrl: './contractor-modal.component.html',
  styleUrl: '../../../../shared/styles/management-modal.scss',
})
export class ContractorModalComponent {
  readonly data = inject<EntityDialogData<Contractor>>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<ContractorModalComponent, boolean>);
  private readonly notification = inject(NotificationService);
  state: ViewState = { status: 'idle', message: '' };
  private readonly service = inject(ContractorService);

  form = {
    name: String(this.data.row?.name ?? ''),
    taxNumber: String(this.data.row?.taxNumber ?? ''),
    type: Number(this.data.row?.type ?? 1),
    email: String(this.data.row?.email ?? ''),
    phone: String(this.data.row?.phone ?? ''),
    address: String(this.data.row?.address ?? ''),
  };
  contractorTypes: FormSelectOption[] = [
    { value: 1, label: 'Dostawca' },
    { value: 2, label: 'Odbiorca' },
    { value: 3, label: 'Oba' },
  ];

  contractorType(): string {
    const type = Number(this.data.row?.type);
    if (type === 1) return 'Dostawca';
    if (type === 2) return 'Odbiorca';
    if (type === 3) return 'Oba';
    return '—';
  }

  readonly title = dialogTitle(this.data, {
    details: 'Szczegóły kontrahenta',
    delete: 'Usuń kontrahenta',
    edit: 'Edytuj kontrahenta',
    add: 'Dodaj kontrahenta',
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
