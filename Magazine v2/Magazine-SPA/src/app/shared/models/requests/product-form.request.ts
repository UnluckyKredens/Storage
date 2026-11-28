export interface ProductForm {
  name: string;
  sku: string;
  barcode: string;
  categoryId: string;
  unitOfMeasureId: string;
  purchasePrice: number;
  salePrice: number;
  minimumQuantity: number;
  optimumQuantity: number | null;
  description: string;
  imageUrl: string;
  isActive: boolean;
}
