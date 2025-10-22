using MagazineAPIApplication.Common;
using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIApplication.Common.Interfaces;
using MagazineAPIApplication.Common.Security;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Enums;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public class CreateShipmentRequestCommandHandler(
    IRepository<Shipment> shipmentRepository,
    IRepository<Product> productRepository,
    IRepository<Warehouse> warehouseRepository,
    IRepository<UnitOfMeasure> unitRepository,
    IRepository<Location> locationRepository,
    IRepository<Inventory> inventoryRepository,
    IWarehouseContext warehouseContext,
    ICurrentUser currentUser,
    IDocumentNumberGenerator numberGenerator,
    IUnitOfWork unitOfWork,
    IShipmentReservationService shipmentReservationService,
    IAuditLogWriter auditLogWriter,
    IPublisher publisher) : ICommandHandler<CreateShipmentRequestCommand, Guid>
{
    public async ValueTask<Guid> Handle(CreateShipmentRequestCommand command, CancellationToken cancellationToken)
    {
        await unitOfWork.LockAsync(StockLocks.Reservation, cancellationToken);
        var destinationWarehouseId = warehouseContext.WarehouseId
            ?? throw new CommandValidationException("Wybierz magazyn, dla którego składasz prośbę.");

        if (command.Items.Count == 0)
            throw new CommandValidationException("Dodaj co najmniej jedną pozycję zapotrzebowania.");

        var destinationWarehouse = await warehouseRepository.FirstOrDefaultAsync(
            warehouse => warehouse.Id == destinationWarehouseId,
            cancellationToken)
            ?? throw new CommandValidationException("Magazyn docelowy nie istnieje.");

        var builder = new ShipmentItemBuilder(productRepository, unitRepository);
        var items = await builder.BuildAsync(command.Items, cancellationToken);

        var sourceWarehouse = await FindSourceWarehouseAsync(
            destinationWarehouse.Id,
            items,
            cancellationToken);
        var sourceIsHub = sourceWarehouse.IsHub;

        var now = DateTime.UtcNow;
        var shipment = new Shipment
        {
            Id = Guid.NewGuid(),
            Number = await numberGenerator.GenerateAsync(destinationWarehouse.Id, "REQ", now, cancellationToken),
            SourceWarehouseId = sourceWarehouse.Id,
            DestinationWarehouseId = destinationWarehouse.Id,
            CreatedByUserId = currentUser.UserId,
            CreatedOnUtc = now,
            Status = ShipmentStatus.PendingApproval,
            Items = items
        };

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await shipmentRepository.AddAsync(shipment, ct);
            await shipmentReservationService.ReserveAsync(
                shipment,
                items,
                "Rezerwacja towaru pod zapotrzebowanie.",
                ct,
                allowPartial: sourceIsHub);
            await auditLogWriter.RecordAsync(
                new AuditLogRecord(
                    "Create",
                    nameof(Shipment),
                    shipment.Id.ToString(),
                    $"Utworzono zapotrzebowanie {shipment.Number}."),
                ct);
        }, cancellationToken);

        await publisher.Publish(new ShipmentRequestedEvent(
            shipment.Id,
            shipment.SourceWarehouseId,
            shipment.DestinationWarehouseId,
            currentUser.UserId,
            shipment.Number,
            shipment.Items.Count), cancellationToken);

        return shipment.Id;
    }

    private async Task<Warehouse> FindSourceWarehouseAsync(
        Guid destinationWarehouseId,
        IReadOnlyList<ShipmentItem> requestedItems,
        CancellationToken cancellationToken)
    {
        var allWarehouses = await warehouseRepository.AllAsync(cancellationToken);
        // Magazyn przeładunkowy może zrealizować zapotrzebowanie częściowo.
        var hub = allWarehouses.FirstOrDefault(warehouse => warehouse.IsHub);
        if (hub is not null && hub.Id != destinationWarehouseId)
            return hub;

        var candidates = allWarehouses
            .Where(warehouse => warehouse.Id != destinationWarehouseId)
            .OrderBy(warehouse => warehouse.Name)
            .ToArray();

        var stock = await LoadAvailableStockAsync(requestedItems, cancellationToken);

        // Przy równych zapasach wygrywa pierwszy magazyn w kolejności alfabetycznej.
        Warehouse? bestWarehouse = null;
        var bestTotal = 0m;
        foreach (var candidate in candidates)
        {
            var total = GetTotalIfAvailable(candidate.Id, requestedItems, stock);
            if (total is null || (bestWarehouse is not null && total.Value <= bestTotal))
                continue;

            bestWarehouse = candidate;
            bestTotal = total.Value;
        }

        return bestWarehouse ?? throw new CommandValidationException(
            "Nie znaleziono magazynu, który pokrywa całe zapotrzebowanie z tej prośby.");
    }

    private async Task<Dictionary<(Guid WarehouseId, Guid ProductId), decimal>> LoadAvailableStockAsync(
        IReadOnlyList<ShipmentItem> requestedItems,
        CancellationToken cancellationToken)
    {
        var locations = await locationRepository.AllAsync(cancellationToken);
        var warehouseByLocationId = locations.ToDictionary(
            location => location.Id,
            location => location.WarehouseId);

        var requestedProductIds = requestedItems
            .Select(item => item.ProductId)
            .ToArray();
        var inventories = await inventoryRepository.FilterByAsync(
            inventory => requestedProductIds.Contains(inventory.ProductId),
            cancellationToken);

        var stock = new Dictionary<(Guid WarehouseId, Guid ProductId), decimal>();
        foreach (var inventory in inventories)
        {
            if (!warehouseByLocationId.TryGetValue(inventory.LocationId, out var warehouseId))
                continue;

            var key = (warehouseId, inventory.ProductId);
            var availableSoFar = stock.GetValueOrDefault(key);
            stock[key] = availableSoFar + inventory.AvailableQuantity;
        }

        return stock;
    }

    private static decimal? GetTotalIfAvailable(
        Guid warehouseId,
        IReadOnlyList<ShipmentItem> requestedItems,
        Dictionary<(Guid WarehouseId, Guid ProductId), decimal> stock)
    {
        var total = 0m;
        foreach (var item in requestedItems)
        {
            var available = stock.GetValueOrDefault((warehouseId, item.ProductId));
            if (available < item.Quantity) return null;
            total += available;
        }
        return total;
    }
}
