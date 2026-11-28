import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { TableNavigationComponent } from '../../shared/components/table-navigation-component/table-navigation-component.component';
import { EntityListOptions } from '../../shared/models/ui/entity-list-options.model';
import { ViewState } from '../../shared/models/state/view-state.model';

export const entityListPageImports = [MatButtonModule, MatPaginatorModule, MatSortModule, MatTableModule, TableNavigationComponent];

export class EntityList<T extends { id: string }> {
  readonly dataSource = new MatTableDataSource<T>([]);
  state: ViewState = { status: 'idle', message: '' };
  private paginator: MatPaginator | null = null;

  constructor(private readonly options: EntityListOptions<T>) {}

  connect(sort: MatSort, paginator: MatPaginator): void {
    this.dataSource.sort = sort;
    this.dataSource.paginator = paginator;
    this.paginator = paginator;
  }

  load(): void {
    this.state = { status: 'loading', message: '' };
    this.options.service.getAll().subscribe({
      next: (rows) => {
        this.dataSource.data = rows;
        this.state = { status: 'idle', message: '' };
      },
      error: (error: HttpErrorResponse) => this.showError(error),
    });
  }

  search(value: string): void {
    this.dataSource.filter = value.trim().toLowerCase();
    this.paginator?.firstPage();
  }

  showDetails(row: T): void {
    this.options.service.getById(row.id).subscribe({
      next: (details) => this.openModal('details', details),
      error: (error: HttpErrorResponse) => this.showError(error),
    });
  }

  add(): void {
    this.openModal('form', null).subscribe((saved) => saved && this.reloadWithMessage(this.options.messages.added));
  }

  edit(row: T): void {
    this.openModal('form', row).subscribe((saved) => saved && this.reloadWithMessage(this.options.messages.updated));
  }

  remove(row: T): void {
    this.openModal('delete', row).subscribe((confirmed) => {
      if (!confirmed) return;
      this.options.service.delete(row.id).subscribe({
        next: () => this.reloadWithMessage(this.options.messages.removed),
        error: (error: HttpErrorResponse) => this.showError(error),
      });
    });
  }

  private reloadWithMessage(message: string): void {
    this.options.notification.success(message);
    this.load();
  }

  private openModal(mode: 'details' | 'form' | 'delete', row: T | null) {
    const widths = { details: '640px', form: '720px', delete: '480px' };
    return this.options.dialog.open(this.options.modal, { width: widths[mode], maxWidth: '95vw', data: { mode, row } }).afterClosed();
  }

  private showError(error: HttpErrorResponse): void {
    const message = error.error?.message ?? this.options.messages.loadError;
    this.state = { status: 'error', message };
    this.options.notification.error(message);
  }
}
