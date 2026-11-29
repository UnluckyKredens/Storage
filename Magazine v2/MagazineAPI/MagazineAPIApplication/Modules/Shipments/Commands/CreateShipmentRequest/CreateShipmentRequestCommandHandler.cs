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

        var requestedItems = new List<RequestedShipmentItem>();
        foreach (var item in command.Items)
        {
            var product = await ShipmentHelper.ResolveProductAsync(productRepository, item, cancellationToken);
            QuantityRules.Ensure(item.Quantity, (await unitRepository.FirstOrDefaultAsync(unit => unit.Id == product.UnitOfMeasureId, cancellationToken))?.AllowsFraction ?? false);
            requestedItems.Add(new RequestedShipmentItem(
                product,
                ShipmentHelper.ResolveShipmentBarcode(product, item.Barcode),
                item.Quantity));
        }

        requestedItems = requestedItems
            .GroupBy(item => item.Product.Id)
            .Select(group =>
            {
                var first = group.First();
                if (group.Sum(item => item.Quantity) > QuantityRules.MaxQuantity)
                    throw new CommandValidationException($"Ilość nie może przekraczać {QuantityRules.MaxQuantity:N0}.");
                return new RequestedShipmentItem(
                    first.Product,
                    first.Barcode,
                    group.Sum(item => item.Quantity));
            })
            .ToList();

        var sourceWarehouse = await ShipmentHelper.FindSourceWarehouseAsync(
            warehouseRepository,
            locationRepository,
            inventoryRepository,
            destinationWarehouse.Id,
            requestedItems,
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
            Items = requestedItems
                .Select(item => new ShipmentItem
                {
                    Id = Guid.NewGuid(),
                    ProductId = item.Product.Id,
                    Barcode = item.Barcode,
                    Quantity = item.Quantity
                })
                .ToList()
        };

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await shipmentRepository.AddAsync(shipment, ct);
            await shipmentReservationService.ReserveAsync(
                shipment,
                shipment.Items.ToArray(),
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
}
