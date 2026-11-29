export interface Warehouse {
  id: string;
  name: string;
  address: string | null;
  taxNumber: string | null;
  description: string | null;
  isHub: boolean;
}
