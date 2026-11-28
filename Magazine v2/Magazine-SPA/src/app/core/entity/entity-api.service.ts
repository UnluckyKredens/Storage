import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { warehouseScoped } from '../http/warehouse-scoped';

export abstract class EntityApiService<T, F> {
  protected readonly http = inject(HttpClient);
  protected readonly apiUrl: string;

  private readonly scoped: boolean;

  protected constructor(resource: string, scoped = false) {
    this.apiUrl = `${environment.apiUrl}/${resource}`;
    this.scoped = scoped;
  }

  getAll(): Observable<T[]> {
    return this.http.get<T[]>(this.apiUrl, this.scoped ? warehouseScoped() : {});
  }

  getById(id: string): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}/${id}`, this.scoped ? warehouseScoped() : {});
  }

  save(id: string | null, form: F): Observable<T> {
    return id ? this.http.put<T>(`${this.apiUrl}/${id}`, form) : this.http.post<T>(this.apiUrl, form);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
