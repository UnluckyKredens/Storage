using Mediator;

namespace MagazineAPIApplication.Modules.Roles;

public record DeleteRoleCommand(Guid Id) : ICommand<bool>;
