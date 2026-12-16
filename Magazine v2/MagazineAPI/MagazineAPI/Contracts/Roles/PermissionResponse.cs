namespace MagazineAPI.Contracts.Roles;

public record PermissionResponse(
    string Code,
    string Name,
    string? Description);
