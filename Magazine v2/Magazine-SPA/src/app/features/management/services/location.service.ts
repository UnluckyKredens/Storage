import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { EntityApiService } from '../../../core/entity/entity-api.service';
import { Location } from '../../../shared/models/entities/location.model';
import { SelectOption } from '../../../shared/models/ui/select-option.model';
import { Warehouse } from '../../../shared/models/entities/warehouse.model';

@Injectable({ providedIn: 'root' })
export class LocationService extends EntityApiService<Location, { warehouseId: string; locationCode: string; description: string }> {
  constructor() {
    super('Locations', true);
  }

  getFormOptions(): Observable<SelectOption[]> {
    return this.http
      .get<Warehouse[]>(`${this.apiUrl}/page-data`)
      .pipe(map((items) => items.map((item) => ({ value: item.id, label: item.name }))));
  }
}
