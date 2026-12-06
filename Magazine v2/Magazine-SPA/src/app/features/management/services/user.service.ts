import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { User } from '../../../shared/models/entities/user.model';
import { UserForm } from '../../../shared/models/requests/user-form.request';
import { Role } from '../../../shared/models/entities/role.model';
import { Warehouse } from '../../../shared/models/entities/warehouse.model';
import { UserFormOptions } from '../../../shared/models/responses/user-form-options.response';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Users`;

  getAll(): Observable<User[]> {
    return this.http.get<User[]>(this.apiUrl);
  }

  getById(id: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`);
  }

  save(id: string | null, form: UserForm): Observable<User> {
    const body = { ...form, warehouseId: form.warehouseId || null, password: !id || form.password ? form.password : undefined };
    return id ? this.http.put<User>(`${this.apiUrl}/${id}`, body) : this.http.post<User>(this.apiUrl, body);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getFormOptions(): Observable<UserFormOptions> {
    return this.http.get<{ roles: Role[]; warehouses: Warehouse[] }>(`${this.apiUrl}/page-data`).pipe(
      map((data) => ({
        roles: data.roles.map((item) => ({ value: item.id, label: item.name })),
        warehouses: data.warehouses.map((item) => ({ value: item.id, label: item.name })),
        administratorRoleIds: data.roles.filter((item) => item.hasAllPermissions).map((item) => item.id),
      })),
    );
  }
}
