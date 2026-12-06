import { StorefrontPackingOrderItem } from './storefront-packing-order-item.model';

export interface StorefrontPackingOrder {
  id: string;
  number: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  deliveryAddress: string | null;
  assignedWarehouseId: string | null;
  assignedWarehouseName: string;
  status: string;
  currentLocation: string;
  createdOnUtc: string;
  acceptedOnUtc: string | null;
  completedOnUtc: string | null;
  totalValue: number;
  items: StorefrontPackingOrderItem[];
}
