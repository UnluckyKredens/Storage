using Mediator;

namespace MagazineAPIApplication.Modules.Permissions;

public record SavePermissionCommand(Guid? Id, string Code, string Name, string? Description) : ICommand<PermissionView>;
