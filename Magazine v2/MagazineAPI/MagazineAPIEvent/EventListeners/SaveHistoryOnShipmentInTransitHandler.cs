using MagazineAPIDomain.Entities.History;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIEvent.EventListeners;

public class SaveHistoryOnShipmentInTransitHandler(IRepository<ShipmentHistory> histories)
    : INotificationHandler<ShipmentInTransitEvent>
{
    public async ValueTask Handle(ShipmentInTransitEvent notification, CancellationToken cancellationToken)
    {
        var details = $"Wysyłka {notification.Number} jest w drodze.";

        var history = notification.ToHistory(notification.UserId, "in_transit", details);
        await histories.AddAsync(history, cancellationToken);
    }
}
