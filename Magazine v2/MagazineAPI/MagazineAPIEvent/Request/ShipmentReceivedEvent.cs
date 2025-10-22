using Mediator;

namespace MagazineAPIEvent.Request;

public record ShipmentReceivedEvent(
    Guid ShipmentId,
    Guid SourceWarehouseId,
    Guid DestinationWarehouseId,
    Guid UserId,
    string Number,
    int ItemCount,
    string? Notes)
    : ShipmentEvent(ShipmentId, SourceWarehouseId, DestinationWarehouseId, Number), INotification;
