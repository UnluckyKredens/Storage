using Microsoft.AspNetCore.Authorization;

namespace MagazineAPI.Authorization;

public class HasPermissionAttribute : AuthorizeAttribute
{
    internal const string PolicyPrefix = "Permission:";

    internal const char AlternativeSeparator = '|';

    public HasPermissionAttribute(string permissionCode, params string[] alternativeCodes)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(permissionCode);
        Policy = $"{PolicyPrefix}{string.Join(AlternativeSeparator, alternativeCodes.Prepend(permissionCode))}";
    }
}
