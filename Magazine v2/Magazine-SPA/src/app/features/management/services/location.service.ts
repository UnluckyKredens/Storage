import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { warehouseScoped } from '../../../core/http/warehouse-scoped';
import { Location } from '../../../shared/models/entities/location.model';
import { LocationForm } from '../../../shared/models/requests/location-form.request';
import { SelectOption } from '../../../shared/models/ui/select-option.model';
import { Warehouse } from '../../../shared/models/entities/warehouse.model';

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Locations`;

  getAll(): Observable<Location[]> {
    return this.http.get<Location[]>(this.apiUrl, warehouseScoped());
  }

  getById(id: string): Observable<Location> {
    return this.http.get<Location>(`${this.apiUrl}/${id}`, warehouseScoped());
  }

  save(id: string | null, form: LocationForm): Observable<Location> {
    return id ? this.http.put<Location>(`${this.apiUrl}/${id}`, form) : this.http.post<Location>(this.apiUrl, form);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getFormOptions(): Observable<SelectOption[]> {
    return this.http
      .get<Warehouse[]>(`${this.apiUrl}/page-data`)
      .pipe(map((items) => items.map((item) => ({ value: item.id, label: item.name }))));
  }
}
