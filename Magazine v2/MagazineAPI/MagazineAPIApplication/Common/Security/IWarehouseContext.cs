using MagazineAPIApplication.Common.Exceptions;

namespace MagazineAPIApplication.Common.Security;

public interface IWarehouseContext
{
    Guid? UserId { get; }
    bool IsAdministrator { get; }
    Guid? WarehouseId { get; }
    bool CanAccess(Guid warehouseId);
}

internal static class WarehouseContextExtensions
{
    internal static void EnsureWarehouseAssignedOrAdmin(this IWarehouseContext context)
    {
        if (!context.IsAdministrator && context.WarehouseId is null)
            throw new ForbiddenOperationException("Użytkownik nie ma przypisanego magazynu.");
    }
}
