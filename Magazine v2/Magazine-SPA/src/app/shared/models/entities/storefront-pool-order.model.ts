import { StorefrontPoolItem } from './storefront-pool-item.model';

export interface StorefrontPoolOrder {
  id: string;
  number: string;
  customerName: string;
  deliveryAddress: string | null;
  notes: string | null;
  createdOnUtc: string;
  expiresOnUtc: string;
  totalValue: number;
  canFulfil: boolean;
  items: StorefrontPoolItem[];
}
