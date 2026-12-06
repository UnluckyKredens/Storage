export interface WarehouseOperationItem {
  id: string;
  productId: string;
  productName: string;
  sourceLocationCode: string | null;
  destinationLocationCode: string | null;
  quantity: number;
  targetQuantity: number | null;
}
