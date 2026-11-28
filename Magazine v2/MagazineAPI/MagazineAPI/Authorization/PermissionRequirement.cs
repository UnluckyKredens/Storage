using Microsoft.AspNetCore.Authorization;

namespace MagazineAPI.Authorization;

public sealed record PermissionRequirement(string PermissionCode) : IAuthorizationRequirement
{
    /// <summary>Kody uprawnień, z których wystarczy posiadać jeden.</summary>
    public IReadOnlyList<string> PermissionCodes { get; } =
        PermissionCode.Split(HasPermissionAttribute.AlternativeSeparator,
            StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
}
