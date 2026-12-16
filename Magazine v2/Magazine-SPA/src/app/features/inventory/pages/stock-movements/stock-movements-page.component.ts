import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { TableNavigationComponent } from '../../../../shared/components/table-navigation-component/table-navigation-component.component';
import { AccountService } from '../../../../core/auth/services/account.service';
import { NotificationService } from '../../../../shared/services/notification.service';
import { StockMovement } from '../../models/inventory.models';
import { StockMovementService } from '../../services/stock-movement.service';
import { onWarehouseChange } from '../../../../core/auth/on-warehouse-change';

@Component({
  selector: 'app-stock-movements-page',
  imports: [DatePipe, MatPaginatorModule, MatSortModule, MatTableModule, TableNavigationComponent],
  templateUrl: './stock-movements-page.component.html',
  styleUrl: '../../../../shared/styles/management-page.scss',
})
export class StockMovementsPageComponent implements OnInit, AfterViewInit {
  private readonly account = inject(AccountService);
  private initialized = false;

  constructor() {
    onWarehouseChange(this.account, () => {
      if (this.initialized) this.load();
    });
  }

  private readonly service = inject(StockMovementService);
  private readonly notification = inject(NotificationService);

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  readonly displayedColumns = [
    'createdOnUtc',
    'type',
    'productName',
    'warehouseName',
    'locationCode',
    'quantityChange',
    'quantityAfter',
    'sourceNumber',
    'createdBy',
    'notes',
  ];
  readonly dataSource = new MatTableDataSource<StockMovement>([]);
  loading = false;
  searchValue = '';

  ngOnInit(): void {
    this.initialized = true;
    this.load();
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
  }

  load(): void {
    this.loading = true;
    this.service.getAll({ limit: 1000 }).subscribe({
      next: (rows) => {
        this.dataSource.data = rows;
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => this.showError(error),
    });
  }

  search(value: string): void {
    this.searchValue = value;
    this.dataSource.filter = value.trim().toLowerCase();
    this.paginator.firstPage();
  }

  movementType(type: number, sourceType: string | null): string {
    if (type === 2 && sourceType === 'StorefrontOrder') {
      return 'Wydanie zewnętrzne (WZ)';
    }
    return (
      {
        1: 'Korekta ręczna',
        2: 'Wydanie międzymagazynowe (MM)',
        3: 'Przyjęcie międzymagazynowe (MM)',
        4: 'Rezerwacja',
        5: 'Zwolnienie rezerwacji',
        6: 'Korekta',
        7: 'Inwentaryzacja',
        8: 'Przyjęcie wewnętrzne (PZ)',
        9: 'Rozchód wewnętrzny (RW)',
        10: 'Zmiana lokalizacji (ZL): wydanie',
        11: 'Zmiana lokalizacji (ZL): przyjęcie',
        12: 'Przyjęcie zewnętrzne (PZ)',
      }[type] ?? `Typ ${type}`
    );
  }

  private showError(error: HttpErrorResponse): void {
    this.notification.error(error.error?.message ?? 'Nie udało się pobrać ruchów magazynowych.');
    this.loading = false;
  }
}
