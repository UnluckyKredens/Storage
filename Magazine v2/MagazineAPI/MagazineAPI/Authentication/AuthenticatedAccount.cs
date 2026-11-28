namespace MagazineAPI.Authentication;

public record AuthenticatedAccount(Guid UserId, Guid RoleId, Guid? WarehouseId)
{
    public static readonly object ContextKey = new();
}
