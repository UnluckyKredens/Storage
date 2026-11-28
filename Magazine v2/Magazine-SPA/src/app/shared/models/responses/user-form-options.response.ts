import { SelectOption } from '../ui/select-option.model';

export interface UserFormOptions {
  roles: SelectOption[];
  warehouses: SelectOption[];
  administratorRoleIds: string[];
}
