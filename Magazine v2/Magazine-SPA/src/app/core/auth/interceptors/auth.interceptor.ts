import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { takeUntil } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { WAREHOUSE_SCOPED } from '../../http/warehouse-scoped';
import { AccountService } from '../services/account.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(environment.apiUrl)) return next(request);

  const account = inject(AccountService);
  const token = localStorage.getItem('token');
  const activeWarehouseId = localStorage.getItem('activeWarehouseId');
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (activeWarehouseId) headers['X-Warehouse-Id'] = activeWarehouseId;

  const result = next(request.clone({ setHeaders: headers }));
  return request.context.get(WAREHOUSE_SCOPED) ? result.pipe(takeUntil(account.warehouseChanges)) : result;
};
