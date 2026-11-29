using MagazineAPIDomain.Authorization;
using MagazineAPIDomain.Entities;

namespace MagazineAPIApplication.Modules.Permissions;

internal static class PermissionMapper
{
    public static PermissionView ToView(Permission item) => new(item.Id, item.Code, item.Name, item.Description, IsSystemPermission(item));
    private static readonly HashSet<string> SystemCodes = new(StringComparer.OrdinalIgnoreCase)
    {
        PermissionCodes.RolesManage,
        PermissionCodes.ProductsRead, PermissionCodes.ProductsManage,
        PermissionCodes.InventoryRead, PermissionCodes.InventoryManage,
        PermissionCodes.WarehousesRead, PermissionCodes.WarehousesManage,
        PermissionCodes.ContractorsRead, PermissionCodes.ContractorsManage,
        PermissionCodes.UsersRead, PermissionCodes.UsersManage, PermissionCodes.DictionariesManage,
        PermissionCodes.ShipmentsRead, PermissionCodes.ShipmentsCreate, PermissionCodes.ShipmentsApprove,
        PermissionCodes.PurchaseOrdersRead, PermissionCodes.PurchaseOrdersCreate, PermissionCodes.PurchaseOrdersApprove
    };

    public static bool IsSystemPermission(Permission item) => SystemCodes.Contains(item.Code);
}
