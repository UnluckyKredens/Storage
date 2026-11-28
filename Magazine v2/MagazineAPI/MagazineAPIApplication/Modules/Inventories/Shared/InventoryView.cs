namespace MagazineAPIApplication.Modules.Inventories;

public record InventoryView(
    Guid Id, Guid ProductId, string ProductName, Guid LocationId,
    string LocationCode, Guid WarehouseId, string WarehouseName,
    decimal Quantity, decimal ReservedQuantity, decimal AvailableQuantity);
