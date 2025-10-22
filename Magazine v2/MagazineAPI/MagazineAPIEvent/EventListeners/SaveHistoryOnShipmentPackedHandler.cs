using MagazineAPIDomain.Entities.History;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIEvent.EventListeners;

public class SaveHistoryOnShipmentPackedHandler(IRepository<ShipmentHistory> histories)
    : INotificationHandler<ShipmentPackedEvent>
{
    public async ValueTask Handle(ShipmentPackedEvent notification, CancellationToken cancellationToken)
    {
        var details = $"Spakowano wysyłkę {notification.Number}, pozycji: {notification.ItemCount}.";

        var history = notification.ToHistory(notification.UserId, "packed", details);
        await histories.AddAsync(history, cancellationToken);
    }
}
