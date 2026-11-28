import { effect, untracked } from '@angular/core';
import { AccountService } from './services/account.service';

/**
 * Wywołuje `handler` przy każdej zmianie aktywnego magazynu. Pierwsze uruchomienie efektu nie jest zmianą,
 * więc strona, która sama załadowała dane w `ngOnInit`, nie pobiera ich drugi raz.
 * Wywołuj w konstruktorze (kontekst wstrzykiwania).
 */
export function onWarehouseChange(account: AccountService, handler: () => void): void {
  let lastWarehouseId = account.activeWarehouseId();
  effect(() => {
    const warehouseId = account.activeWarehouseId();
    if (warehouseId === lastWarehouseId) return;
    lastWarehouseId = warehouseId;
    // Wylogowanie czyści magazyn – bez sesji nie ładujemy danych (dałoby to 401 i błąd w oknie).
    if (!localStorage.getItem('token')) return;
    untracked(handler);
  });
}
