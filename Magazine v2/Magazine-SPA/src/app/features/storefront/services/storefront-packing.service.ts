import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { warehouseScoped } from '../../../core/http/warehouse-scoped';
import { StorefrontOrderHistory } from '../../../shared/models/entities/storefront-order-history.model';
import { StorefrontPackingOrder } from '../../../shared/models/entities/storefront-packing-order.model';
import { StorefrontPoolOrder } from '../../../shared/models/entities/storefront-pool-order.model';

@Injectable({ providedIn: 'root' })
export class StorefrontPackingService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Storefront/orders`;

  getPackingOrders(): Observable<StorefrontPackingOrder[]> {
    return this.http.get<StorefrontPackingOrder[]>(`${this.apiUrl}/packing`, warehouseScoped());
  }

  accept(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/accept`, {});
  }

  cancel(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/cancel`, {});
  }

  pack(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/pack`, {});
  }

  getHistory(status: number | null, days: number): Observable<StorefrontOrderHistory[]> {
    const params: Record<string, number> = { days };
    if (status !== null) params['status'] = status;
    return this.http.get<StorefrontOrderHistory[]>(`${this.apiUrl}/history`, { params, ...warehouseScoped() });
  }

  ship(id: string, carrierName: string, trackingNumber: string | null): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/ship`, { carrierName, trackingNumber });
  }

  getPool(): Observable<StorefrontPoolOrder[]> {
    return this.http.get<StorefrontPoolOrder[]>(`${this.apiUrl}/pool`, warehouseScoped());
  }

  claim(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/claim`, {});
  }
}
