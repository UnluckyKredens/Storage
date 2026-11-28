import { WarehouseDashboardAlert } from '../entities/warehouse-dashboard-alert.model';
import { WarehouseDashboardBackorder } from '../entities/warehouse-dashboard-backorder.model';

export interface WarehouseDashboard {
  productCount: number;
  inventoryItemCount: number;
  totalQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  activeReservationCount: number;
  pendingShipmentCount: number;
  sentShipmentCount: number;
  inTransitShipmentCount: number;
  alerts: WarehouseDashboardAlert[];
  backorders: WarehouseDashboardBackorder[];
}
