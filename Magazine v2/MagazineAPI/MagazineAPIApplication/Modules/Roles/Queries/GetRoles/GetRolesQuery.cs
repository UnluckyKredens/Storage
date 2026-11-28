using MagazineAPIApplication.Modules.Roles;
using Mediator;

namespace MagazineAPIApplication.Modules.Roles;

public record GetRolesQuery : IQuery<IReadOnlyList<RolePermissionsResult>>;
