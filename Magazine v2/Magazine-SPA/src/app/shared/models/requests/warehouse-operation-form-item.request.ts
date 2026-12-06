export interface WarehouseOperationFormItem {
  productId: string;
  sourceLocationId: string | null;
  destinationLocationId: string | null;
  quantity: number;
  targetQuantity: number | null;
}
