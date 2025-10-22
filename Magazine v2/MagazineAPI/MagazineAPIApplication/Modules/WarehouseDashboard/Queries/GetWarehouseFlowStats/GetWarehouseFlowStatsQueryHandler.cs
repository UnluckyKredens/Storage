using MagazineAPIApplication.Common.Security;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Entities.History;
using MagazineAPIDomain.Enums;
using MagazineAPIDomain.Repositories;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace MagazineAPIApplication.Modules.WarehouseDashboard;

public class GetWarehouseFlowStatsQueryHandler(
    IRepository<StockMovement> stockMovementRepository,
    IRepository<ShipmentHistory> shipmentHistoryRepository,
    IRepository<Location> locationRepository,
    IRepository<Product> productRepository,
    IWarehouseContext warehouseContext) : IQueryHandler<GetWarehouseFlowStatsQuery, WarehouseFlowStatsView>
{
    public const int MaxDays = 90;
    private const int TopProductCount = 5;

    private static readonly StockMovementType[] FlowTypes =
    [
        StockMovementType.TransferOut,
        StockMovementType.TransferIn,
        StockMovementType.InternalReceipt,
        StockMovementType.InternalIssue,
        StockMovementType.ExternalPurchaseReceipt
    ];

    public async ValueTask<WarehouseFlowStatsView> Handle(GetWarehouseFlowStatsQuery query, CancellationToken cancellationToken)
    {
        warehouseContext.EnsureWarehouseAssignedOrAdmin();

        var days = Math.Clamp(query.Days, 1, MaxDays);
        var toUtc = DateTime.UtcNow;
        var fromDate = DateOnly.FromDateTime(toUtc).AddDays(-(days - 1));
        var fromUtc = fromDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

        var locationsQuery = locationRepository.Query();
        if (warehouseContext.WarehouseId is { } activeWarehouseId)
            locationsQuery = locationsQuery.Where(location => location.WarehouseId == activeWarehouseId);
        var locations = await locationsQuery
            .Select(location => new { LocationId = location.Id, location.WarehouseId })
            .ToListAsync(cancellationToken);
        var locationIds = locations.Select(location => location.LocationId).ToArray();
        var warehouseIds = locations.Select(location => location.WarehouseId).Distinct().ToArray();

        var changes = await stockMovementRepository.Query()
            .Where(item => item.CreatedOnUtc >= fromUtc && FlowTypes.Contains(item.Type) && locationIds.Contains(item.LocationId))
            .Select(item => new { item.CreatedOnUtc, item.ProductId, item.QuantityChange })
            .ToListAsync(cancellationToken);

        var daily = Enumerable.Range(0, days)
            .Select(offset => fromDate.AddDays(offset))
            .Select(date =>
            {
                var dayChanges = changes.Where(change => DateOnly.FromDateTime(change.CreatedOnUtc) == date).ToList();
                return new WarehouseFlowDayView(
                    date,
                    dayChanges.Where(change => change.QuantityChange > 0).Sum(change => change.QuantityChange),
                    dayChanges.Where(change => change.QuantityChange < 0).Sum(change => -change.QuantityChange));
            })
            .ToArray();

        var topProductRows = changes
            .GroupBy(change => change.ProductId)
            .Select(group => new
            {
                ProductId = group.Key,
                Inbound = group.Where(change => change.QuantityChange > 0).Sum(change => change.QuantityChange),
                Outbound = group.Where(change => change.QuantityChange < 0).Sum(change => -change.QuantityChange)
            })
            .OrderByDescending(row => row.Inbound + row.Outbound)
            .Take(TopProductCount)
            .ToList();
        var topProductIds = topProductRows.Select(row => row.ProductId).ToArray();
        var productNames = await productRepository.Query()
            .Where(product => topProductIds.Contains(product.Id))
            .ToDictionaryAsync(product => product.Id, product => product.Name, cancellationToken);
        var topProducts = topProductRows
            .Select(row => new WarehouseFlowProductView(
                row.ProductId, productNames.GetValueOrDefault(row.ProductId, string.Empty), row.Inbound, row.Outbound))
            .ToArray();

        var inbound = daily.Sum(day => day.Inbound);
        var outbound = daily.Sum(day => day.Outbound);

        return new WarehouseFlowStatsView(
            days, fromUtc, toUtc, inbound, outbound, inbound - outbound, changes.Count, daily, topProducts,
            await BuildShipmentFlowAsync(warehouseIds, fromUtc, cancellationToken));
    }

    private async Task<WarehouseShipmentFlowView> BuildShipmentFlowAsync(
        Guid[] warehouseIds, DateTime fromUtc, CancellationToken cancellationToken)
    {
        var events = await shipmentHistoryRepository.Query()
            .Where(item => item.CreatedOnUtc >= fromUtc &&
                (warehouseIds.Contains(item.SourceWarehouseId) || warehouseIds.Contains(item.DestinationWarehouseId)))
            .Select(item => new { item.EventType })
            .ToListAsync(cancellationToken);

        int Count(string eventType) => events.Count(item => item.EventType == eventType);

        return new WarehouseShipmentFlowView(
            Count("created"), Count("requested"), Count("approved"), Count("in_transit"), Count("received"), Count("cancelled"));
    }
}
