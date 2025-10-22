using Mediator;

namespace MagazineAPIApplication.Modules.Authentication;

public record GetUserPermissionsQuery(Guid UserId) : IQuery<IReadOnlyList<string>>;
