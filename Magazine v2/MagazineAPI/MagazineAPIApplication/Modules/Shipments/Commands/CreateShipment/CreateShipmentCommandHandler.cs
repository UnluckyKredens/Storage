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

public class CreateShipmentCommandHandler(
    IRepository<Shipment> shipmentRepository,
    IRepository<Product> productRepository,
    IRepository<Warehouse> warehouseRepository,
    IRepository<UnitOfMeasure> unitRepository,
    IWarehouseContext warehouseContext,
    ICurrentUser currentUser,
    IDocumentNumberGenerator numberGenerator,
    IUnitOfWork unitOfWork,
    IShipmentReservationService shipmentReservationService,
    IAuditLogWriter auditLogWriter,
    IPublisher publisher) : ICommandHandler<CreateShipmentCommand, Guid>
{
    public async ValueTask<Guid> Handle(CreateShipmentCommand command, CancellationToken cancellationToken)
    {
        await unitOfWork.LockAsync(StockLocks.Reservation, cancellationToken);
        var sourceWarehouseId = warehouseContext.WarehouseId
            ?? throw new CommandValidationException("Wybierz magazyn źródłowy.");

        if (command.DestinationWarehouseId == Guid.Empty)
            throw new CommandValidationException("Wybierz magazyn docelowy.");
        if (command.DestinationWarehouseId == sourceWarehouseId)
            throw new CommandValidationException("Magazyn docelowy musi być inny niż źródłowy.");
        if (command.Items.Count == 0)
            throw new CommandValidationException("Dodaj co najmniej jedną pozycję wysyłki.");

        var sourceWarehouse = await warehouseRepository.FirstOrDefaultAsync(
            warehouse => warehouse.Id == sourceWarehouseId,
            cancellationToken)
            ?? throw new CommandValidationException("Magazyn źródłowy nie istnieje.");
        var destinationWarehouse = await warehouseRepository.FirstOrDefaultAsync(
            warehouse => warehouse.Id == command.DestinationWarehouseId,
            cancellationToken)
            ?? throw new CommandValidationException("Magazyn docelowy nie istnieje.");

        if (!warehouseContext.CanAccess(sourceWarehouse.Id))
            throw new ForbiddenOperationException("Brak dostępu do magazynu źródłowego.");

        var builder = new ShipmentItemBuilder(productRepository, unitRepository);
        var items = await builder.BuildAsync(command.Items, cancellationToken);

        var now = DateTime.UtcNow;
        var shipment = new Shipment
        {
            Id = Guid.NewGuid(),
            Number = await numberGenerator.GenerateAsync(sourceWarehouse.Id, "MM", now, cancellationToken),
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
                "Rezerwacja towaru pod wysyłkę.",
                ct);
            await auditLogWriter.RecordAsync(
                new AuditLogRecord(
                    "Create",
                    nameof(Shipment),
                    shipment.Id.ToString(),
                    $"Utworzono wysyłkę {shipment.Number}."),
                ct);
        }, cancellationToken);

        await publisher.Publish(new ShipmentCreatedEvent(
            shipment.Id,
            shipment.SourceWarehouseId,
            shipment.DestinationWarehouseId,
            currentUser.UserId,
            shipment.Number,
            shipment.Items.Count), cancellationToken);

        return shipment.Id;
    }
}
