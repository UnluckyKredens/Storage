import { WarehouseDashboardAlert } from '../entities/warehouse-dashboard-alert.model';
import { WarehouseDashboardBackorder } from '../entities/warehouse-dashboard-backorder.model';
import { PurchaseOrderPageData } from '../responses/purchase-order-page-data.response';

export interface ReplenishmentModalData {
  mode: 'purchase' | 'request';
  hubName: string | null;
  pageData: PurchaseOrderPageData;
  alerts: WarehouseDashboardAlert[];
  backorders: WarehouseDashboardBackorder[];
}
