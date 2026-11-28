export interface WarehouseDashboardAlert {
  type: string;
  warehouseId: string;
  warehouseName: string;
  productId: string;
  productName: string;
  availableQuantity: number;
  minimumQuantity: number;
  optimumQuantity: number | null;
  message: string;
}
