import { Product } from '../entities/product.model';

export interface ProductPage {
  list: Product[];
  total: number;
}
