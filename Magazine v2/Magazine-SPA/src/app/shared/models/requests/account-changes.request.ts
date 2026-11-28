export interface AccountChanges {
  login: string;
  firstName: string;
  lastName: string;
  email: string;
  currentPassword: string | null;
  newPassword: string | null;
}
