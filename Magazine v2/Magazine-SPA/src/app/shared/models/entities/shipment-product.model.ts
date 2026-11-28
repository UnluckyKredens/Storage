export interface ShipmentProduct {
  productId: string;
  name: string;
  sku: string;
  barcode: string;
  availableQuantity: number;
  unitSymbol: string | null;
  unitAllowsFraction: boolean;
}
