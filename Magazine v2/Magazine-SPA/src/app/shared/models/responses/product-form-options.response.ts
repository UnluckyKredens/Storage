import { SelectOption } from '../ui/select-option.model';

export interface ProductFormOptions {
  categories: SelectOption[];
  units: SelectOption[];
  fractionalUnits: Record<string, boolean>;
}
