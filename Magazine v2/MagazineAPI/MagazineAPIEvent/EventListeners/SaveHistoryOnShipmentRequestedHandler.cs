using MagazineAPIDomain.Entities.History;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIEvent.EventListeners;

public class SaveHistoryOnShipmentRequestedHandler(IRepository<ShipmentHistory> histories)
    : INotificationHandler<ShipmentRequestedEvent>
{
    public async ValueTask Handle(ShipmentRequestedEvent notification, CancellationToken cancellationToken)
    {
        var details = $"Złożono prośbę o wysyłkę {notification.Number}, pozycji: {notification.ItemCount}.";

        var history = notification.ToHistory(notification.UserId, "requested", details);
        await histories.AddAsync(history, cancellationToken);
    }
}
