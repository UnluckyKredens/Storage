using Mediator;

namespace MagazineAPIApplication.Modules.Users;

public record DeleteUserCommand(
    Guid UserId,
    Guid ActorUserId) : ICommand<bool>;
