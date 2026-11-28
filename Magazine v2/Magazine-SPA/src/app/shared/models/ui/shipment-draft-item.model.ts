import { ShipmentFormItem } from '../requests/shipment-form-item.request';

export interface ShipmentDraftItem extends ShipmentFormItem {
  productId: string;
  barcode: string;
  productName: string;
  sku: string;
  availableQuantity: number;
  unitSymbol: string | null;
  lookupMode: 'barcode' | 'product';
}
