import { SelectOption } from '../ui/select-option.model';

export interface InventoryFormOptions {
  products: SelectOption[];
  locations: SelectOption[];
  fractionalProducts: Record<string, boolean>;
}
