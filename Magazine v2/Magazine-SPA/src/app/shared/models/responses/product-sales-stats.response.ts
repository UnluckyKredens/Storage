import { ProductSales } from '../entities/product-sales.model';

export interface ProductSalesStats {
  days: number;
  fromUtc: string;
  toUtc: string;
  orderCount: number;
  soldQuantity: number;
  revenue: number;
  bestSellers: ProductSales[];
  worstSellers: ProductSales[];
}
