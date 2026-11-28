import { PurchaseOrderContractor } from '../entities/purchase-order-contractor.model';
import { PurchaseOrderProduct } from '../entities/purchase-order-product.model';
import { Warehouse } from '../entities/warehouse.model';

export interface PurchaseOrderPageData {
  warehouse: Warehouse;
  suppliers: PurchaseOrderContractor[];
  products: PurchaseOrderProduct[];
  hubWarehouseName: string | null;
}
