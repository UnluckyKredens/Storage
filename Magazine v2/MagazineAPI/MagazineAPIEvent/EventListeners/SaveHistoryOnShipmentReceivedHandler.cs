using MagazineAPIDomain.Entities.History;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIEvent.EventListeners;

public class SaveHistoryOnShipmentReceivedHandler(IRepository<ShipmentHistory> histories)
    : INotificationHandler<ShipmentReceivedEvent>
{
    public async ValueTask Handle(ShipmentReceivedEvent notification, CancellationToken cancellationToken)
    {
        var details = $"Odebrano wysyłkę {notification.Number}, pozycji: {notification.ItemCount}.";
        if (!string.IsNullOrWhiteSpace(notification.Notes))
            details = $"{details} Uwagi z odbioru: {notification.Notes.Trim()}";

        var history = notification.ToHistory(notification.UserId, "received", details);
        await histories.AddAsync(history, cancellationToken);
    }
}
