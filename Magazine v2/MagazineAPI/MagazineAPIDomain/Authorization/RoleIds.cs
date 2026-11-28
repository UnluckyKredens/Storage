namespace MagazineAPIDomain.Authorization;

public static class RoleIds
{
    public static readonly Guid Administrator = Guid.Parse("10000000-0000-0000-0000-000000000001");
    public static readonly Guid Manager = Guid.Parse("10000000-0000-0000-0000-000000000002");
    public static readonly Guid User = Guid.Parse("10000000-0000-0000-0000-000000000003");

    public static bool IsSystem(Guid id) => id == Administrator || id == Manager || id == User;
}
