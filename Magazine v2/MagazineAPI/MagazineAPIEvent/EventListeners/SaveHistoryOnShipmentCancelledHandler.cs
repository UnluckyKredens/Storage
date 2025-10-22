using MagazineAPIDomain.Entities.History;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIEvent.EventListeners;

public class SaveHistoryOnShipmentCancelledHandler(IRepository<ShipmentHistory> histories)
    : INotificationHandler<ShipmentCancelledEvent>
{
    public async ValueTask Handle(ShipmentCancelledEvent notification, CancellationToken cancellationToken)
    {
        var details = $"Anulowano wysyłkę {notification.Number}.";

        var history = notification.ToHistory(notification.UserId, "cancelled", details);
        await histories.AddAsync(history, cancellationToken);
    }
}
