using MagazineAPIApplication.Modules.Roles;
using Mediator;

namespace MagazineAPIApplication.Modules.Roles;

public record GetRoleQuery(Guid Id) : IQuery<RolePermissionsResult>;
