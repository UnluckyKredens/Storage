using Mediator;

namespace MagazineAPIApplication.Modules.Permissions;

public record DeletePermissionCommand(Guid Id) : ICommand<bool>;
