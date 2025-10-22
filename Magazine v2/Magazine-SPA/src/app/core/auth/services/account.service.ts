import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, forkJoin, map, Observable, of, shareReplay, Subject, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { NotificationService } from '../../../shared/services/notification.service';
import { administratorRoleId } from '../roles';

export interface AccountUser {
  id: string;
  login: string;
  firstName: string;
  lastName: string;
  email: string;
  roleId: string;
  roleName: string;
  warehouseId: string | null;
  warehouseName: string | null;
}

export interface WarehouseOption {
  id: string;
  name: string;
}

export interface AccountChanges {
  login: string;
  firstName: string;
  lastName: string;
  email: string;
  currentPassword: string | null;
  newPassword: string | null;
}

export interface UpdatedAccount {
  token: string;
  user: AccountUser;
}

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly notification = inject(NotificationService);
  private userRequest: Observable<AccountUser> | null = null;
  private permissionsRequest: Observable<string[]> | null = null;
  private warehousesRequest: Observable<WarehouseOption[]> | null = null;
  private permissionsLoaded = false;
  readonly warehouseChanges = new Subject<string | null>();
  readonly user = signal<AccountUser | null>(null);
  readonly permissionCodes = signal<string[]>([]);
  readonly permissionNames = signal<Record<string, string>>({});
  readonly warehouses = signal<WarehouseOption[]>([]);
  readonly activeWarehouseId = signal<string | null>(localStorage.getItem('activeWarehouseId'));
  readonly activeWarehouse = computed(
    () => this.warehouses().find((warehouse) => warehouse.id === this.activeWarehouseId()) ?? null,
  );

  load(): Observable<AccountUser> {
    const currentUser = this.user();
    if (currentUser) return of(currentUser);
    if (this.userRequest) return this.userRequest;

    this.userRequest = this.http.get<AccountUser>(`${environment.apiUrl}/Auth/me`).pipe(
      tap((user) => {
        this.user.set(user);
        if (user.warehouseId) this.setActiveWarehouse(user.warehouseId);
      }),
      finalize(() => (this.userRequest = null)),
      shareReplay(1),
    );
    return this.userRequest;
  }

  hasPermission(code: string): boolean {
    return this.user()?.roleId === administratorRoleId || this.permissionCodes().includes(code);
  }

  ensureLoaded(): void {
    forkJoin([this.load(), this.loadPermissions()]).subscribe({
      error: () => this.notification.error('Nie udało się pobrać danych konta i uprawnień.'),
    });
  }

  loadWarehouses(): Observable<WarehouseOption[]> {
    if (this.warehousesRequest) return this.warehousesRequest;
    this.warehousesRequest = this.http
      .get<WarehouseOption[]>(`${environment.apiUrl}/Warehouses`)
      .pipe(
        tap((warehouses) => {
          this.warehouses.set(warehouses);
          const selectedExists = warehouses.some(({ id }) => id === this.activeWarehouseId());
          if (!selectedExists) this.setActiveWarehouse(warehouses[0]?.id ?? null);
        }),
        finalize(() => (this.warehousesRequest = null)),
        shareReplay(1),
      );
    return this.warehousesRequest;
  }

  setActiveWarehouse(warehouseId: string | null): void {
    const changed = this.activeWarehouseId() !== warehouseId;
    this.activeWarehouseId.set(warehouseId);
    if (warehouseId) localStorage.setItem('activeWarehouseId', warehouseId);
    else localStorage.removeItem('activeWarehouseId');
    if (changed) this.warehouseChanges.next(warehouseId);
  }

  loadPermissions(): Observable<string[]> {
    if (this.permissionsLoaded) return of(this.permissionCodes());
    if (this.permissionsRequest) return this.permissionsRequest;

    this.permissionsRequest = this.http
      .get<{
        permissionCodes: string[];
        permissions: { code: string; name: string }[];
      }>(`${environment.apiUrl}/Auth/me/permissions`)
      .pipe(
        tap((response) => {
          const names: Record<string, string> = {};
          for (const item of response.permissions ?? []) names[item.code] = item.name;
          this.permissionNames.set(names);
          this.permissionCodes.set(response.permissionCodes);
          this.permissionsLoaded = true;
        }),
        map((response) => response.permissionCodes),
        finalize(() => (this.permissionsRequest = null)),
        shareReplay(1),
      );
    return this.permissionsRequest;
  }

  update(changes: AccountChanges): Observable<UpdatedAccount> {
    return this.http.put<UpdatedAccount>(`${environment.apiUrl}/Auth/me`, changes).pipe(
      tap((result) => {
        localStorage.setItem('token', result.token);
        this.user.set(result.user);
      }),
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    this.user.set(null);
    this.permissionCodes.set([]);
    this.permissionNames.set({});
    this.permissionsLoaded = false;
    this.userRequest = null;
    this.permissionsRequest = null;
    this.warehousesRequest = null;
    this.warehouses.set([]);
    this.setActiveWarehouse(null);
  }
}
