namespace MagazineAPIApplication.Modules.Roles;

public record RolePermissionsResult(
    Guid Id,
    string Name,
    bool HasAllPermissions,
    bool IsSystem,
    IReadOnlyList<string> PermissionCodes);
