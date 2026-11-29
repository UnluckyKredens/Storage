import { MatPaginatorIntl } from '@angular/material/paginator';

export function polishPaginatorIntl(): MatPaginatorIntl {
  const intl = new MatPaginatorIntl();
  intl.itemsPerPageLabel = 'Na stronie:';
  intl.nextPageLabel = 'Następna strona';
  intl.previousPageLabel = 'Poprzednia strona';
  intl.firstPageLabel = 'Pierwsza strona';
  intl.lastPageLabel = 'Ostatnia strona';
  intl.getRangeLabel = (page: number, pageSize: number, length: number): string => {
    if (length === 0 || pageSize === 0) return `0 z ${length}`;
    const start = page * pageSize;
    const end = Math.min(start + pageSize, length);
    return `${start + 1} - ${end} z ${length}`;
  };
  return intl;
}
