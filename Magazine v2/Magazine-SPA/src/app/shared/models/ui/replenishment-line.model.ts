export interface ReplenishmentLine {
  productId: string;
  name: string;
  sku: string;
  available: number;
  backorder: number;
  quantity: number;
  unitPrice: number;
}
