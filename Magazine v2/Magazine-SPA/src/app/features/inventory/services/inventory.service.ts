import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { warehouseScoped } from '../../../core/http/warehouse-scoped';
import { InventoryItem } from '../../../shared/models/entities/inventory-item.model';
import { InventoryFormOptions } from '../../../shared/models/responses/inventory-form-options.response';
import { InventoryPageData } from '../../../shared/models/responses/inventory-page-data.response';
import { InventoryForm } from '../../../shared/models/requests/inventory-form.request';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Inventory`;

  getAll(): Observable<InventoryItem[]> {
    return this.http.get<InventoryItem[]>(this.apiUrl, warehouseScoped());
  }

  getById(id: string): Observable<InventoryItem> {
    return this.http.get<InventoryItem>(`${this.apiUrl}/${id}`, warehouseScoped());
  }

  save(id: string | null, form: InventoryForm): Observable<InventoryItem> {
    return id ? this.http.put<InventoryItem>(`${this.apiUrl}/${id}`, form) : this.http.post<InventoryItem>(this.apiUrl, form);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getFormOptions(): Observable<InventoryFormOptions> {
    return this.http.get<InventoryPageData>(`${this.apiUrl}/page-data`, warehouseScoped()).pipe(
      map((data) => ({
        products: data.products.map((item) => ({ value: item.id, label: item.name })),
        fractionalProducts: Object.fromEntries(data.products.map((item) => [item.id, item.unitAllowsFraction])),
        locations: data.locations.map((item) => ({
          value: item.id,
          label: `${item.warehouseName} / ${item.code}`,
        })),
      })),
    );
  }
}
