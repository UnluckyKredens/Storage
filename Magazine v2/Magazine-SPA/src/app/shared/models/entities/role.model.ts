export interface Role {
  id: string;
  name: string;
  hasAllPermissions: boolean;
  isSystem: boolean;
  permissionCodes: string[];
}
