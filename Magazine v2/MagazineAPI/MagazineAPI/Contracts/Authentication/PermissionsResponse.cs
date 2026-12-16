namespace MagazineAPI.Contracts.Authentication;

public record PermissionNameResponse(string Code, string Name);

public record PermissionsResponse(
    IReadOnlyList<string> PermissionCodes,
    IReadOnlyList<PermissionNameResponse> Permissions);
