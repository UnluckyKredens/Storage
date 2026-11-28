using System.ComponentModel.DataAnnotations;

namespace MagazineAPI.Contracts.Roles;

public class UpdateRolePermissionsRequest
{
    [Required]
    public IReadOnlyCollection<string> PermissionCodes { get; init; } = [];
}
