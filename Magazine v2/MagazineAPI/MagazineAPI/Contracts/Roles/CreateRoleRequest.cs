using System.ComponentModel.DataAnnotations;

namespace MagazineAPI.Contracts.Roles;

public class CreateRoleRequest
{
    [Required, MaxLength(50)]
    public string Name { get; init; } = string.Empty;

    [Required]
    public IReadOnlyCollection<string> PermissionCodes { get; init; } = [];
}
