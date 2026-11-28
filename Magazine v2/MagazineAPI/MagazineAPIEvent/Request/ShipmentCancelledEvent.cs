using Mediator;

namespace MagazineAPIEvent.Request;

public record ShipmentCancelledEvent(Guid ShipmentId, Guid SourceWarehouseId,
    Guid DestinationWarehouseId, Guid? UserId, string Number) : INotification;
