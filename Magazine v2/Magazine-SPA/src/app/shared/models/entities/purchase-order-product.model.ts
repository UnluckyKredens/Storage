export interface PurchaseOrderProduct {
  productId: string;
  name: string;
  sku: string;
  barcode: string;
  purchasePrice: number;
  unitSymbol: string | null;
  unitAllowsFraction: boolean;
}
