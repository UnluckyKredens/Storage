using MagazineAPIApplication.Modules.Roles;
using Mediator;

namespace MagazineAPIApplication.Modules.Roles;

public record SaveRoleCommand(
    Guid? Id,
    string Name,
    IReadOnlyCollection<string>? PermissionCodes = null) : ICommand<RolePermissionsResult>;
