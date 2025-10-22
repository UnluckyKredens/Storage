namespace MagazineAPI.Contracts.Roles;

public record RoleResponse(
    Guid Id,
    string Name,
    bool HasAllPermissions,
    IReadOnlyList<string> PermissionCodes);
