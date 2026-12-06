export interface ShipmentProductOption {
  productId: string;
  name: string;
  sku: string;
  barcode: string;
  unitSymbol: string | null;
  unitAllowsFraction: boolean;
}
