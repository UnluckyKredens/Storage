using Mediator;

namespace MagazineAPIApplication.Modules.Users;

public record GetUsersQuery() : IQuery<IReadOnlyList<UserView>>;
