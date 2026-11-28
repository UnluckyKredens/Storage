import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { UnitOfMeasure } from '../../../shared/models/entities/unit-of-measure.model';
import { UnitForm } from '../../../shared/models/requests/unit-form.request';

@Injectable({ providedIn: 'root' })
export class UnitService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/UnitsOfMeasure`;

  getAll(): Observable<UnitOfMeasure[]> {
    return this.http.get<UnitOfMeasure[]>(this.apiUrl);
  }

  getById(id: string): Observable<UnitOfMeasure> {
    return this.http.get<UnitOfMeasure>(`${this.apiUrl}/${id}`);
  }

  save(id: string | null, form: UnitForm): Observable<UnitOfMeasure> {
    return id ? this.http.put<UnitOfMeasure>(`${this.apiUrl}/${id}`, form) : this.http.post<UnitOfMeasure>(this.apiUrl, form);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
