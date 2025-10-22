using Mediator;

namespace MagazineAPIApplication.Modules.Permissions;

public record GetPermissionCatalogQuery() : IQuery<IReadOnlyList<PermissionView>>;
