using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIDomain.Repositories;

namespace MagazineAPIApplication.Modules.Roles;

public class RolePermissionHelper(IRolePermissionRepository rolePermissionRepository)
{
    public async Task<string[]> ReplaceAsync(
        Guid roleId,
        IReadOnlyCollection<string> permissionCodes,
        CancellationToken cancellationToken)
    {
        var requestedCodes = permissionCodes
            .Where(code => !string.IsNullOrWhiteSpace(code))
            .Select(code => code.Trim().ToLowerInvariant())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Order(StringComparer.Ordinal)
            .ToArray();

        var availablePermissions = await rolePermissionRepository.GetPermissionsAsync(cancellationToken);
        var permissionByCode = availablePermissions.ToDictionary(
            permission => permission.Code,
            StringComparer.OrdinalIgnoreCase);

        var unknownCodes = requestedCodes.Where(code => !permissionByCode.ContainsKey(code)).ToArray();
        if (unknownCodes.Length > 0)
            throw new CommandValidationException($"Nieznane uprawnienia: {string.Join(", ", unknownCodes)}.");

        var permissionIds = requestedCodes.Select(code => permissionByCode[code].Id).ToArray();
        await rolePermissionRepository.ReplaceRolePermissionsAsync(roleId, permissionIds, cancellationToken);
        return requestedCodes;
    }
}
