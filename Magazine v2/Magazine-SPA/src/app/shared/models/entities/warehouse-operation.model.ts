import { WarehouseOperationItem } from './warehouse-operation-item.model';

export interface WarehouseOperation {
  id: string;
  number: string;
  type: string;
  status: string;
  warehouseId: string;
  warehouseName: string;
  completedOnUtc: string;
  notes: string | null;
  items: WarehouseOperationItem[];
}
