import { ShipmentProduct } from '../entities/shipment-product.model';
import { Warehouse } from '../entities/warehouse.model';

export interface ShipmentPageData {
  sourceWarehouse: Warehouse;
  destinationWarehouses: Warehouse[];
  availableProducts: ShipmentProduct[];
}
