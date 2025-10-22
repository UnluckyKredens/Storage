using MagazineAPIDomain.Entities.History;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIEvent.EventListeners;

public class SaveHistoryOnShipmentApprovedHandler(IRepository<ShipmentHistory> histories)
    : INotificationHandler<ShipmentApprovedEvent>
{
    public async ValueTask Handle(ShipmentApprovedEvent notification, CancellationToken cancellationToken)
    {
        var details = $"Wysłano wysyłkę {notification.Number}, pozycji: {notification.ItemCount}.";

        var history = notification.ToHistory(notification.UserId, "approved", details);
        await histories.AddAsync(history, cancellationToken);
    }
}
