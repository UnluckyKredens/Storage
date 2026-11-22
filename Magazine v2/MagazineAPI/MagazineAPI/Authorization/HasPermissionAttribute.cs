using Microsoft.AspNetCore.Authorization;

namespace MagazineAPI.Authorization;

public sealed class HasPermissionAttribute : AuthorizeAttribute
{
    internal const string PolicyPrefix = "Permission:";

    internal const char AlternativeSeparator = '|';

    /// <summary>Wymaga któregokolwiek z podanych uprawnień (jedno lub więcej).</summary>
    public HasPermissionAttribute(string permissionCode, params string[] alternativeCodes)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(permissionCode);
        Policy = $"{PolicyPrefix}{string.Join(AlternativeSeparator, alternativeCodes.Prepend(permissionCode))}";
    }
}
