import { StorefrontPackingAllocation } from './storefront-packing-allocation.model';

export interface StorefrontPackingOrderItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  stockQuantity: number;
  allocations: StorefrontPackingAllocation[];
}
