import { AfterViewInit, Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { EntityList, entityListPageImports } from '../../../../core/entity/entity-list';
import { AccountService } from '../../../../core/auth/services/account.service';
import { NotificationService } from '../../../../shared/services/notification.service';
import { Category } from '../../../../shared/models/entities/category.model';
import { CategoryModalComponent } from '../../modals/category/category-modal.component';
import { CategoryService } from '../../services/category.service';

@Component({
  selector: 'app-categories-page',
  imports: entityListPageImports,
  templateUrl: './categories-page.component.html',
  styleUrl: '../../../../shared/styles/management-page.scss',
})
export class CategoriesPageComponent implements OnInit, AfterViewInit {
  private readonly account = inject(AccountService);
  readonly list = new EntityList<Category>({
    service: inject(CategoryService),
    modal: CategoryModalComponent,
    dialog: inject(MatDialog),
    notification: inject(NotificationService),
    messages: {
      added: 'Kategoria dodana.',
      updated: 'Kategoria została zaktualizowana.',
      removed: 'Kategoria usunięta.',
      loadError: 'Nie udało się pobrać kategorii.',
    },
  });
  readonly displayedColumns = ['name', 'description', 'actions'];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  get canManage(): boolean {
    return this.account.hasPermission('dictionaries.manage');
  }

  ngOnInit(): void {
    this.account.ensureLoaded();
    this.list.load();
  }

  ngAfterViewInit(): void {
    this.list.connect(this.sort, this.paginator);
  }
}
