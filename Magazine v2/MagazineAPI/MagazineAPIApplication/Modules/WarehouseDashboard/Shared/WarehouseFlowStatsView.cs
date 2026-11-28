namespace MagazineAPIApplication.Modules.WarehouseDashboard;

public record WarehouseFlowStatsView(
    int Days,
    DateTime FromUtc,
    DateTime ToUtc,
    decimal InboundQuantity,
    decimal OutboundQuantity,
    decimal NetChange,
    int MovementCount,
    IReadOnlyList<WarehouseFlowDayView> Daily,
    IReadOnlyList<WarehouseFlowProductView> TopProducts,
    WarehouseShipmentFlowView Shipments);

public record WarehouseFlowDayView(DateOnly Date, decimal Inbound, decimal Outbound);

public record WarehouseFlowProductView(Guid ProductId, string ProductName, decimal Inbound, decimal Outbound);

public record WarehouseShipmentFlowView(
    int Created,
    int Requested,
    int Approved,
    int InTransit,
    int Received,
    int Cancelled);
