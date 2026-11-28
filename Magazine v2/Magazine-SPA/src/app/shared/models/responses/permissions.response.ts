export interface PermissionsResponse {
  permissionCodes: string[];
  permissions: { code: string; name: string }[];
}
