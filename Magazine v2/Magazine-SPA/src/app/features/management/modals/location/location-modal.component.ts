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
import { FormTextareaComponent } from '../../../../shared/components/form-textarea/form-textarea.component';
import { Location } from '../../../../shared/models/entities/location.model';
import { SelectOption } from '../../../../shared/models/ui/select-option.model';
import { LocationService } from '../../services/location.service';

@Component({
  selector: 'app-location-modal',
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
  templateUrl: './location-modal.component.html',
  styleUrl: '../../../../shared/styles/management-modal.scss',
})
export class LocationModalComponent implements OnInit {
  readonly data = inject<EntityDialogData<Location>>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<LocationModalComponent, boolean>);
  private readonly notification = inject(NotificationService);
  state: ViewState = { status: 'idle', message: '' };
  private readonly service = inject(LocationService);

  form = {
    warehouseId: String(this.data.row?.warehouseId ?? ''),
    locationCode: String(this.data.row?.locationCode ?? ''),
    description: String(this.data.row?.description ?? ''),
  };
  warehouses: SelectOption[] = [];

  readonly title = dialogTitle(this.data, {
    details: 'Szczegóły lokalizacji',
    delete: 'Usuń lokalizację',
    edit: 'Edytuj lokalizację',
    add: 'Dodaj lokalizację',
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
      next: (warehouses) => (this.warehouses = warehouses),
      error: () => this.notification.error('Nie udało się pobrać magazynów.'),
    });
  }
}
