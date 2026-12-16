using MagazineAPIApplication.Modules.Roles;
using Mediator;

namespace MagazineAPIApplication.Modules.Roles;

public record GetPermissionsQuery : IQuery<IReadOnlyList<PermissionResult>>;
