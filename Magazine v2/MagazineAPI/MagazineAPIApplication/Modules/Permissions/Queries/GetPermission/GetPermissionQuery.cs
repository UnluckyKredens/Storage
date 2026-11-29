using Mediator;

namespace MagazineAPIApplication.Modules.Permissions;

public record GetPermissionQuery(Guid Id) : IQuery<PermissionView>;
