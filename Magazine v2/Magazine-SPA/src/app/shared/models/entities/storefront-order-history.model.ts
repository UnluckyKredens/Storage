import { StorefrontOrderHistoryItem } from './storefront-order-history-item.model';

export interface StorefrontOrderHistory {
  id: string;
  number: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  deliveryAddress: string | null;
  notes: string | null;
  assignedWarehouseName: string;
  assignedWarehouseAddress: string | null;
  assignedWarehouseTaxNumber: string | null;
  status: string;
  createdOnUtc: string;
  acceptedOnUtc: string | null;
  acceptedBy: string | null;
  packedOnUtc: string | null;
  packedBy: string | null;
  shippedOnUtc: string | null;
  shippedBy: string | null;
  carrierName: string | null;
  carrierTrackingNumber: string | null;
  totalValue: number;
  items: StorefrontOrderHistoryItem[];
}
