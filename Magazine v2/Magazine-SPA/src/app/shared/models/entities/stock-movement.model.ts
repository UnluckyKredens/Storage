export interface StockMovement {
  id: string;
  createdOnUtc: string;
  type: number;
  warehouseId: string;
  warehouseName: string;
  locationId: string;
  locationCode: string;
  productId: string;
  productName: string;
  inventoryId: string | null;
  quantityBefore: number;
  quantityChange: number;
  quantityAfter: number;
  reservedQuantityBefore: number;
  reservedQuantityChange: number;
  reservedQuantityAfter: number;
  sourceType: string | null;
  sourceId: string | null;
  sourceNumber: string | null;
  createdByUserId: string;
  createdBy: string;
  notes: string | null;
}
