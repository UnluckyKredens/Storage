using Mediator;

namespace MagazineAPIApplication.Modules.WarehouseDashboard;

public record GetWarehouseFlowStatsQuery(int Days) : IQuery<WarehouseFlowStatsView>;
