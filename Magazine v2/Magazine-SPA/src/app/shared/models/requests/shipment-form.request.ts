import { ShipmentFormItem } from './shipment-form-item.request';

export interface ShipmentForm {
  destinationWarehouseId: string;
  items: ShipmentFormItem[];
}
