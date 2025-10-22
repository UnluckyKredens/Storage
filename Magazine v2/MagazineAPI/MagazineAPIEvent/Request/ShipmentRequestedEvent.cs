using Mediator;

namespace MagazineAPIEvent.Request;

public record ShipmentRequestedEvent(
    Guid ShipmentId,
    Guid SourceWarehouseId,
    Guid DestinationWarehouseId,
    Guid UserId,
    string Number,
    int ItemCount)
    : ShipmentEvent(ShipmentId, SourceWarehouseId, DestinationWarehouseId, Number), INotification;
