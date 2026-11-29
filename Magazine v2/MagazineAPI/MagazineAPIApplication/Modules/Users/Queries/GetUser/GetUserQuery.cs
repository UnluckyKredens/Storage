using Mediator;

namespace MagazineAPIApplication.Modules.Users;

public record GetUserQuery(Guid Id) : IQuery<UserView>;
