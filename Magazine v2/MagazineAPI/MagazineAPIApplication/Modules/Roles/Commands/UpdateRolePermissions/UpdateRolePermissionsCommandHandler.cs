using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIApplication.Modules.Roles;
using MagazineAPIDomain.Authorization;
using MagazineAPIDomain.Repositories;
using Mediator;

namespace MagazineAPIApplication.Modules.Roles;

public class UpdateRolePermissionsCommandHandler(
    IRolePermissionRepository rolePermissionRepository)
    : ICommandHandler<UpdateRolePermissionsCommand, RolePermissionsResult>
{
    public async ValueTask<RolePermissionsResult> Handle(
        UpdateRolePermissionsCommand command,
        CancellationToken cancellationToken)
    {
        var role = await rolePermissionRepository.GetRoleWithPermissionsAsync(
            command.RoleId,
            cancellationToken);

        if (role is null)
        {
            throw new ResourceNotFoundException("Rola nie została znaleziona.");
        }

        if (role.Id == RoleIds.Administrator)
        {
            throw new CommandValidationException(
                "Uprawnienia administratora są zawsze pełne i nie podlegają konfiguracji.");
        }

        var savedCodes = await new RolePermissionHelper(rolePermissionRepository)
            .ReplaceAsync(role.Id, command.PermissionCodes, cancellationToken);

        return new RolePermissionsResult(
            role.Id,
            role.Name,
            false,
            savedCodes);
    }
}
