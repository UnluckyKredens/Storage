import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { warehouseScoped } from '../../../core/http/warehouse-scoped';
import { WarehouseOperation } from '../../../shared/models/entities/warehouse-operation.model';
import { WarehouseOperationForm } from '../../../shared/models/requests/warehouse-operation-form.request';

@Injectable({ providedIn: 'root' })
export class WarehouseOperationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/WarehouseOperations`;

  getAll(): Observable<WarehouseOperation[]> {
    return this.http.get<WarehouseOperation[]>(this.apiUrl, warehouseScoped());
  }

  complete(form: WarehouseOperationForm): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(`${this.apiUrl}/complete`, form);
  }
}
