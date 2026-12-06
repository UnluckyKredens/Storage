import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { warehouseScoped } from '../../../core/http/warehouse-scoped';
import { Shipment } from '../../../shared/models/entities/shipment.model';
import { ShipmentHistory } from '../../../shared/models/entities/shipment-history.model';
import { ShipmentPageData } from '../../../shared/models/responses/shipment-page-data.response';
import { ShipmentProduct } from '../../../shared/models/entities/shipment-product.model';
import { ShipmentProductOption } from '../../../shared/models/entities/shipment-product-option.model';
import { ShipmentForm } from '../../../shared/models/requests/shipment-form.request';
import { ShipmentRequestForm } from '../../../shared/models/requests/shipment-request-form.request';
import { ShipmentReceiveForm } from '../../../shared/models/requests/shipment-receive-form.request';

@Injectable({ providedIn: 'root' })
export class ShipmentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Shipments`;

  getAll(): Observable<Shipment[]> {
    return this.http.get<Shipment[]>(this.apiUrl, warehouseScoped());
  }

  getReady(): Observable<Shipment[]> {
    return this.http.get<Shipment[]>(`${this.apiUrl}/ready`, warehouseScoped());
  }

  getPending(): Observable<Shipment[]> {
    return this.http.get<Shipment[]>(`${this.apiUrl}/pending`, warehouseScoped());
  }

  getById(id: string): Observable<Shipment> {
    return this.http.get<Shipment>(`${this.apiUrl}/${id}`, warehouseScoped());
  }

  lookup(identifier: string): Observable<Shipment> {
    const params = new HttpParams().set('identifier', identifier);
    return this.http.get<Shipment>(`${this.apiUrl}/lookup`, { params, ...warehouseScoped() });
  }

  getHistory(id: string): Observable<ShipmentHistory[]> {
    return this.http.get<ShipmentHistory[]>(`${this.apiUrl}/${id}/history`, warehouseScoped());
  }

  getPageData(): Observable<ShipmentPageData> {
    return this.http.get<ShipmentPageData>(`${this.apiUrl}/page-data`, warehouseScoped());
  }

  getProductOptions(): Observable<ShipmentProductOption[]> {
    return this.http.get<ShipmentProductOption[]>(`${this.apiUrl}/product-options`, warehouseScoped());
  }

  getProductByBarcode(barcode: string): Observable<ShipmentProduct> {
    const params = new HttpParams().set('barcode', barcode);
    return this.http.get<ShipmentProduct>(`${this.apiUrl}/product-by-barcode`, { params, ...warehouseScoped() });
  }

  getProduct(productId: string): Observable<ShipmentProduct> {
    const params = new HttpParams().set('productId', productId);
    return this.http.get<ShipmentProduct>(`${this.apiUrl}/product`, { params, ...warehouseScoped() });
  }

  create(form: ShipmentForm): Observable<Shipment> {
    return this.http.post<Shipment>(this.apiUrl, form);
  }

  createRequest(form: ShipmentRequestForm): Observable<Shipment> {
    return this.http.post<Shipment>(`${this.apiUrl}/request`, form);
  }

  approve(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/approve`, {});
  }

  pack(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/pack`, {});
  }

  dispatch(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/dispatch`, {});
  }

  cancel(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/cancel`, {});
  }

  markInTransit(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/in-transit`, {});
  }

  receive(id: string, form: ShipmentReceiveForm): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/receive`, form);
  }
}
