import { ShipmentProduct } from '../entities/shipment-product.model';
import { SelectOption } from './select-option.model';

export interface ShipmentModalData {
  sourceWarehouseName: string;
  destinations?: SelectOption[];
  availableProducts?: ShipmentProduct[];
  mode?: 'create' | 'request';
}
