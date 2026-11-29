import { effect, untracked } from '@angular/core';
import { AccountService } from './services/account.service';

export function onWarehouseChange(account: AccountService, handler: () => void): void {
  let lastWarehouseId = account.activeWarehouseId();
  effect(() => {
    const warehouseId = account.activeWarehouseId();
    if (warehouseId === lastWarehouseId) return;
    lastWarehouseId = warehouseId;
    if (!localStorage.getItem('token')) return;
    untracked(handler);
  });
}
