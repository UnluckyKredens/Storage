import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { takeUntil } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AccountService } from '../services/account.service';

const warehouseResources = [
  'Inventory',
  'Locations',
  'Shipments',
  'PurchaseOrders',
  'WarehouseDashboard',
  'WarehouseOperations',
  'StockMovements',
];

function isApiRequest(target: URL): boolean {
  const api = new URL(environment.apiUrl, window.location.origin);
  if (target.origin !== api.origin) return false;
  if (target.pathname === api.pathname) return true;
  return target.pathname.startsWith(`${api.pathname}/`);
}

function isWarehouseRequest(pathname: string): boolean {
  if (pathname.includes('/Storefront/orders')) return true;
  const segments = pathname.split('/');
  return warehouseResources.some((resource) => segments.includes(resource));
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const target = new URL(request.url, window.location.origin);
  if (!isApiRequest(target)) return next(request);

  const account = inject(AccountService);
  const token = localStorage.getItem('token');
  const activeWarehouseId = account.activeWarehouseId();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (activeWarehouseId) headers['X-Warehouse-Id'] = activeWarehouseId;
  const result = next(request.clone({ setHeaders: headers }));

  if (request.method !== 'GET' || !isWarehouseRequest(target.pathname)) return result;
  return result.pipe(takeUntil(account.warehouseChanges));
};
