import { PurchaseOrderFormItem } from './purchase-order-form-item.request';

export interface PurchaseOrderForm {
  contractorId: string;
  items: PurchaseOrderFormItem[];
  notes: string | null;
}
