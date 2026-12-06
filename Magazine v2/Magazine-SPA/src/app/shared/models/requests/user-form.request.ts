export interface UserForm {
  login: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  roleId: string;
  warehouseId: string | null;
}
