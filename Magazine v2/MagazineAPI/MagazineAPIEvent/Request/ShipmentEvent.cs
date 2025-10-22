using MagazineAPIDomain.Entities.History;

namespace MagazineAPIEvent.Request;

public abstract record ShipmentEvent(
    Guid ShipmentId,
    Guid SourceWarehouseId,
    Guid DestinationWarehouseId,
    string Number)
{
    public ShipmentHistory ToHistory(Guid? userId, string eventType, string details) => new()
    {
        ShipmentId = ShipmentId,
        SourceWarehouseId = SourceWarehouseId,
        DestinationWarehouseId = DestinationWarehouseId,
        UserId = userId,
        EventType = eventType,
        Details = details,
        CreatedOnUtc = DateTime.UtcNow
    };
}
