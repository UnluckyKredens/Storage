using System.Security.Claims;
using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIApplication.Common.Security;
using MagazineAPIDomain.Authorization;

namespace MagazineAPI.Authentication;

public class HttpWarehouseContext(IHttpContextAccessor httpContextAccessor)
    : IWarehouseContext
{
    private AuthenticatedAccount? Account => httpContextAccessor.HttpContext?.Items[AuthenticatedAccount.ContextKey] as AuthenticatedAccount;

    public Guid? UserId => Account?.UserId;

    public bool IsAdministrator => Account?.RoleId == RoleIds.Administrator;

    public Guid? WarehouseId
    {
        get
        {
            var assignedWarehouseId = Account?.WarehouseId;
            if (assignedWarehouseId is not null)
            {
                return assignedWarehouseId;
            }

            if (!IsAdministrator)
            {
                return null;
            }

            var header = httpContextAccessor.HttpContext?.Request.Headers["X-Warehouse-Id"]
                .FirstOrDefault();
            if (string.IsNullOrWhiteSpace(header)) return null;

            if (!Guid.TryParse(header, out var warehouseId) || warehouseId == Guid.Empty)
                throw new CommandValidationException("Niepoprawny nagłówek magazynu.");

            return warehouseId;
        }
    }

    public bool CanAccess(Guid warehouseId)
    {
        if (IsAdministrator && WarehouseId is null)
            return true;

        return WarehouseId == warehouseId;
    }
}
