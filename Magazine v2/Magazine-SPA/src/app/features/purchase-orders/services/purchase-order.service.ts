import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { warehouseScoped } from '../../../core/http/warehouse-scoped';
import { PurchaseOrder } from '../../../shared/models/entities/purchase-order.model';
import { PurchaseOrderPageData } from '../../../shared/models/responses/purchase-order-page-data.response';
import { PurchaseOrderForm } from '../../../shared/models/requests/purchase-order-form.request';
import { PurchaseOrderApproveForm } from '../../../shared/models/requests/purchase-order-approve-form.request';
import { PurchaseOrderReceiveForm } from '../../../shared/models/requests/purchase-order-receive-form.request';

@Injectable({ providedIn: 'root' })
export class PurchaseOrderService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/PurchaseOrders`;

  getAll(): Observable<PurchaseOrder[]> {
    return this.http.get<PurchaseOrder[]>(this.apiUrl, warehouseScoped());
  }

  getPageData(): Observable<PurchaseOrderPageData> {
    return this.http.get<PurchaseOrderPageData>(`${this.apiUrl}/page-data`, warehouseScoped());
  }

  create(form: PurchaseOrderForm): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(this.apiUrl, form);
  }

  approve(id: string, form: PurchaseOrderApproveForm): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/approve`, form);
  }

  receive(id: string, form: PurchaseOrderReceiveForm): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/receive`, form);
  }
}
