namespace MagazineAPIApplication.Modules.Permissions;

public record PermissionView(Guid Id, string Code, string Name, string? Description, bool IsSystem);
