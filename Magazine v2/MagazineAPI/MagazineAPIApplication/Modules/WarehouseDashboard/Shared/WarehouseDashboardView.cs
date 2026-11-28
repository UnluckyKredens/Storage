namespace MagazineAPIApplication.Modules.WarehouseDashboard;

public record WarehouseDashboardView(
    int ProductCount,
    int InventoryItemCount,
    decimal TotalQuantity,
    decimal ReservedQuantity,
    decimal AvailableQuantity,
    int ActiveReservationCount,
    int PendingShipmentCount,
    int SentShipmentCount,
    int InTransitShipmentCount,
    IReadOnlyList<WarehouseDashboardAlertView> Alerts,
    IReadOnlyList<WarehouseDashboardBackorderView> Backorders);

public record WarehouseDashboardBackorderView(
    Guid WarehouseId,
    Guid ProductId,
    string ProductName,
    decimal Quantity);

public record WarehouseDashboardAlertView(
    string Type,
    Guid WarehouseId,
    string WarehouseName,
    Guid ProductId,
    string ProductName,
    decimal AvailableQuantity,
    decimal MinimumQuantity,
    decimal? OptimumQuantity,
    string Message);
