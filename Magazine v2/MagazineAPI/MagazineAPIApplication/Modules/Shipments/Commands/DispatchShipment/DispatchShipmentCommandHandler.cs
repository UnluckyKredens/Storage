using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIApplication.Common.Interfaces;
using MagazineAPIApplication.Common.Security;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Enums;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public class DispatchShipmentCommandHandler(
    IRepository<Shipment> shipmentRepository,
    IRepository<ShipmentItem> shipmentItemRepository,
    IRepository<Inventory> inventoryRepository,
    IRepository<Location> locationRepository,
    IRepository<StockReservation> reservationRepository,
    IShipmentReservationService shipmentReservationService,
    IWarehouseContext warehouseContext,
    ICurrentUser currentUser,
    IUnitOfWork unitOfWork,
    IAuditLogWriter auditLogWriter,
    IPublisher publisher) : ICommandHandler<DispatchShipmentCommand, bool>
{
    public async ValueTask<bool> Handle(DispatchShipmentCommand command, CancellationToken cancellationToken)
    {
        await unitOfWork.LockAsync(StockLocks.Reservation, cancellationToken);
        var shipment = await shipmentRepository.FirstOrDefaultAsync(
            item => item.Id == command.ShipmentId,
            cancellationToken)
            ?? throw new ResourceNotFoundException("Wysyłka nie została znaleziona.");

        if (shipment.Status != ShipmentStatus.Packed)
            throw new CommandValidationException("Tylko spakowana wysyłka może zostać wysłana.");
        if (!warehouseContext.CanAccess(shipment.SourceWarehouseId))
            throw new ForbiddenOperationException("Brak dostępu do magazynu źródłowego.");

        var items = await shipmentItemRepository.FilterByAsync(
            item => item.ShipmentId == shipment.Id,
            cancellationToken);
        if (items.Count == 0)
            throw new CommandValidationException("Wysyłka nie ma pozycji.");

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await shipmentReservationService.ReserveMissingAsync(shipment, items, "Uzupełnienie rezerwacji przed wysłaniem.", ct);
            var activeReservations = await reservationRepository.FilterByAsync(
                reservation =>
                    reservation.SourceType == "Shipment" &&
                    reservation.SourceId == shipment.Id &&
                    reservation.Status == StockReservationStatus.Active,
                ct);

            var helper = new ShipmentDispatchHelper(inventoryRepository, locationRepository, reservationRepository, publisher);
            if (activeReservations.Count > 0)
                await helper.ConsumeReservationsAsync(shipment, items, activeReservations, ct);
            else
                await helper.ConsumeAvailableStockAsync(shipment, items, ct);

            shipment.Status = ShipmentStatus.InTransit;
            shipment.SentByUserId = currentUser.UserId;
            shipment.SentOnUtc = DateTime.UtcNow;
            await shipmentRepository.UpdateAsync(shipment, ct);
        }, cancellationToken);

        await auditLogWriter.RecordAsync(
            new AuditLogRecord(
                "Dispatch",
                nameof(Shipment),
                shipment.Id.ToString(),
                $"Wysłano wysyłkę {shipment.Number}, jest w drodze."),
            cancellationToken);

        await publisher.Publish(new ShipmentApprovedEvent(
            shipment.Id,
            shipment.SourceWarehouseId,
            shipment.DestinationWarehouseId,
            currentUser.UserId,
            shipment.Number,
            items.Count), cancellationToken);

        await publisher.Publish(new ShipmentInTransitEvent(
            shipment.Id,
            shipment.SourceWarehouseId,
            shipment.DestinationWarehouseId,
            currentUser.UserId,
            shipment.Number), cancellationToken);

        return true;
    }
}
