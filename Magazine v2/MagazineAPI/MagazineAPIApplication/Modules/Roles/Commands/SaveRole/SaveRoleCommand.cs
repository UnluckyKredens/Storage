using MagazineAPIApplication.Modules.Roles;
using Mediator;

namespace MagazineAPIApplication.Modules.Roles;

public record SaveRoleCommand(Guid? Id, string Name) : ICommand<RolePermissionsResult>;
