import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, of, switchMap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Role } from '../../../shared/models/entities/role.model';
import { RoleForm } from '../../../shared/models/requests/role-form.request';
import { PermissionOption } from '../../../shared/models/responses/permission-option.response';
import { SelectOption } from '../../../shared/models/ui/select-option.model';

@Injectable({ providedIn: 'root' })
export class RoleService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Roles`;

  getAll(): Observable<Role[]> {
    return this.http.get<Role[]>(this.apiUrl);
  }

  getById(id: string): Observable<Role> {
    return this.http.get<Role>(`${this.apiUrl}/${id}`);
  }

  save(role: Role | null, form: RoleForm): Observable<Role> {
    if (!role) {
      return this.http
        .post<Role>(this.apiUrl, { name: form.name })
        .pipe(switchMap((createdRole) => this.savePermissions(createdRole.id, form.permissionCodes)));
    }

    if (role.hasAllPermissions) return of(role);

    const saveName =
      role.isSystem || role.name === form.name ? of(role) : this.http.put<Role>(`${this.apiUrl}/${role.id}`, { name: form.name });

    return saveName.pipe(switchMap(() => this.savePermissions(role.id, form.permissionCodes)));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getFormOptions(): Observable<SelectOption[]> {
    return this.http.get<PermissionOption[]>(`${this.apiUrl}/permissions`).pipe(
      map((items) =>
        items.map((item) => ({
          value: item.code,
          label: item.name,
        })),
      ),
    );
  }

  getPermissionNames(): Observable<Record<string, string>> {
    return this.http
      .get<PermissionOption[]>(`${this.apiUrl}/permissions`)
      .pipe(map((items) => Object.fromEntries(items.map((item) => [item.code, item.name]))));
  }

  private savePermissions(id: string, permissionCodes: string[]): Observable<Role> {
    return this.http.put<Role>(`${this.apiUrl}/${id}/permissions`, { permissionCodes });
  }
}
