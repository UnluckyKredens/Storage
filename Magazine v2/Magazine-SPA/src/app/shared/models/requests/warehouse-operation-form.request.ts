import { WarehouseOperationFormItem } from './warehouse-operation-form-item.request';

export interface WarehouseOperationForm {
  type: number;
  warehouseId: string | null;
  notes: string | null;
  items: WarehouseOperationFormItem[];
}
