import { Injectable } from '@angular/core';
import { EntityApiService } from '../../../core/entity/entity-api.service';
import { UnitOfMeasure } from '../../../shared/models/entities/unit-of-measure.model';

@Injectable({ providedIn: 'root' })
export class UnitService extends EntityApiService<UnitOfMeasure, { name: string; symbol: string; allowsFraction: boolean }> {
  constructor() {
    super('UnitsOfMeasure');
  }
}
