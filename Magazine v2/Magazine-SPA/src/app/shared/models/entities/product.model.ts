export interface Product {
  productId: string;
  categoryId: string;
  unitOfMeasureId: string;
  name: string;
  sku: string;
  barcode: string | null;
  description: string | null;
  imageUrl: string | null;
  category: string;
  unitOfMeasure: string;
  purchasePrice: number;
  salePrice: number;
  minimumQuantity: number;
  optimumQuantity: number | null;
  isActive: boolean;
}
