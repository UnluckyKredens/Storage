namespace MagazineAPI.Contracts.Roles;

public record RoleResponse(
    Guid Id,
    string Name,
    bool HasAllPermissions,
    bool IsSystem,
    IReadOnlyList<string> PermissionCodes);
