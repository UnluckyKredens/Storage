import { PurchaseOrderFormItem } from '../requests/purchase-order-form-item.request';

export interface PurchaseOrderDraftItem extends PurchaseOrderFormItem {
  productName: string;
  sku: string;
  barcode: string;
  totalPrice: number;
}
