import { WarehouseFlowDay } from '../entities/warehouse-flow-day.model';
import { WarehouseFlowProduct } from '../entities/warehouse-flow-product.model';
import { WarehouseShipmentFlow } from '../entities/warehouse-shipment-flow.model';

export interface WarehouseFlowStats {
  days: number;
  fromUtc: string;
  toUtc: string;
  inboundQuantity: number;
  outboundQuantity: number;
  netChange: number;
  movementCount: number;
  daily: WarehouseFlowDay[];
  topProducts: WarehouseFlowProduct[];
  shipments: WarehouseShipmentFlow;
}
