using MagazineAPIDomain.Entities.History;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIEvent.EventListeners;

public class SaveHistoryOnShipmentCreatedHandler(IRepository<ShipmentHistory> histories)
    : INotificationHandler<ShipmentCreatedEvent>
{
    public async ValueTask Handle(ShipmentCreatedEvent notification, CancellationToken cancellationToken)
    {
        var details = $"Utworzono wysyłkę {notification.Number}, pozycji: {notification.ItemCount}.";

        var history = notification.ToHistory(notification.UserId, "created", details);
        await histories.AddAsync(history, cancellationToken);
    }
}
