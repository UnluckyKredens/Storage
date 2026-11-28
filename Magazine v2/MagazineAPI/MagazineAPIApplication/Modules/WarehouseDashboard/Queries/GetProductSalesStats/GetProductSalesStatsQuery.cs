using Mediator;

namespace MagazineAPIApplication.Modules.WarehouseDashboard;

public record GetProductSalesStatsQuery(int Days) : IQuery<ProductSalesStatsView>;
