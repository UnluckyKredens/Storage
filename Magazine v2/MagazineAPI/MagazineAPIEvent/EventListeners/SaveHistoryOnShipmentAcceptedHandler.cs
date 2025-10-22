using MagazineAPIDomain.Entities.History;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIEvent.EventListeners;

public class SaveHistoryOnShipmentAcceptedHandler(IRepository<ShipmentHistory> histories)
    : INotificationHandler<ShipmentAcceptedEvent>
{
    public async ValueTask Handle(ShipmentAcceptedEvent notification, CancellationToken cancellationToken)
    {
        var details = $"Zaakceptowano wysyłkę {notification.Number}, pozycji: {notification.ItemCount}.";

        var history = notification.ToHistory(notification.UserId, "accepted", details);
        await histories.AddAsync(history, cancellationToken);
    }
}
