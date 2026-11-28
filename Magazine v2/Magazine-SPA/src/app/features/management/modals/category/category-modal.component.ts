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
import { FormTextareaComponent } from '../../../../shared/components/form-textarea/form-textarea.component';
import { Category } from '../../../../shared/models/entities/category.model';
import { CategoryService } from '../../services/category.service';

@Component({
  selector: 'app-category-modal',
  imports: [
    FormsModule,
    MatDialogModule,
    DialogHeaderComponent,
    CloseDialogActionsComponent,
    DeleteDialogBodyComponent,
    FormDialogActionsComponent,
    FormInputComponent,
    FormTextareaComponent,
  ],
  templateUrl: './category-modal.component.html',
  styleUrl: '../../../../shared/styles/management-modal.scss',
})
export class CategoryModalComponent {
  readonly data = inject<EntityDialogData<Category>>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<CategoryModalComponent, boolean>);
  private readonly notification = inject(NotificationService);
  state: ViewState = { status: 'idle', message: '' };
  private readonly service = inject(CategoryService);

  form = {
    name: String(this.data.row?.name ?? ''),
    description: String(this.data.row?.description ?? ''),
  };

  readonly title = dialogTitle(this.data, {
    details: 'Szczegóły kategorii',
    delete: 'Usuń kategorię',
    edit: 'Edytuj kategorię',
    add: 'Dodaj kategorię',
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
