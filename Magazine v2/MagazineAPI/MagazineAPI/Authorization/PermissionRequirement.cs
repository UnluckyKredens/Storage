using Microsoft.AspNetCore.Authorization;

namespace MagazineAPI.Authorization;

public record PermissionRequirement(string PermissionCode) : IAuthorizationRequirement
{
    public IReadOnlyList<string> PermissionCodes { get; } =
        PermissionCode.Split(HasPermissionAttribute.AlternativeSeparator,
            StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
}
