import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { warehouseScoped } from '../../../core/http/warehouse-scoped';
import { ProductSalesStats } from '../../../shared/models/responses/product-sales-stats.response';
import { WarehouseDashboard } from '../../../shared/models/responses/warehouse-dashboard.response';
import { WarehouseFlowStats } from '../../../shared/models/responses/warehouse-flow-stats.response';

@Injectable({ providedIn: 'root' })
export class WarehouseDashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/WarehouseDashboard`;

  get(): Observable<WarehouseDashboard> {
    return this.http.get<WarehouseDashboard>(this.apiUrl, warehouseScoped());
  }

  getFlow(days: number): Observable<WarehouseFlowStats> {
    return this.http.get<WarehouseFlowStats>(`${this.apiUrl}/flow`, { params: { days }, ...warehouseScoped() });
  }

  getSales(days: number): Observable<ProductSalesStats> {
    return this.http.get<ProductSalesStats>(`${this.apiUrl}/sales`, { params: { days }, ...warehouseScoped() });
  }
}
