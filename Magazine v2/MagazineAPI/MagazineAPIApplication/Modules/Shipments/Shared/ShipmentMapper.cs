using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Enums;

namespace MagazineAPIApplication.Modules.Shipments;

internal static class ShipmentMapper
{
    public static ShipmentView ToView(
        Shipment shipment,
        IReadOnlyDictionary<Guid, Warehouse> warehouses,
        IReadOnlyDictionary<Guid, Product> products,
        IReadOnlyDictionary<Guid, User> users)
    {
        var source = warehouses.GetValueOrDefault(shipment.SourceWarehouseId);
        var destination = warehouses.GetValueOrDefault(shipment.DestinationWarehouseId);

        return new ShipmentView(
            shipment.Id,
            shipment.Number,
            shipment.SourceWarehouseId,
            source?.Name ?? string.Empty,
            shipment.DestinationWarehouseId,
            destination?.Name ?? string.Empty,
            DisplayStatus(shipment.Status),
            shipment.CreatedOnUtc,
            shipment.ApprovedOnUtc,
            shipment.ReceivedOnUtc,
            shipment.Items
                .OrderBy(item => products.GetValueOrDefault(item.ProductId)?.Name ?? string.Empty)
                .Select(item =>
                {
                    var product = products.GetValueOrDefault(item.ProductId);
                    return new ShipmentItemView(
                        item.Id,
                        item.ProductId,
                        product?.Name ?? string.Empty,
                        product?.Sku ?? string.Empty,
                        item.Barcode,
                        item.Quantity,
                        product?.UnitOfMeasure?.Symbol ?? string.Empty);
                })
                .ToArray(),
            source?.Address,
            source?.TaxNumber,
            destination?.Address,
            destination?.TaxNumber,
            UserName(users, shipment.CreatedByUserId),
            UserName(users, shipment.ApprovedByUserId),
            UserName(users, shipment.PackedByUserId),
            shipment.PackedOnUtc,
            UserName(users, shipment.SentByUserId),
            shipment.SentOnUtc,
            UserName(users, shipment.ReceivedByUserId));
    }

    public static Guid[] UserIds(IEnumerable<Shipment> shipments) => shipments
        .SelectMany(shipment => new[]
        {
            shipment.CreatedByUserId, shipment.ApprovedByUserId, shipment.PackedByUserId,
            shipment.SentByUserId, shipment.ReceivedByUserId
        })
        .OfType<Guid>()
        .Distinct()
        .ToArray();

    internal static string? UserName(IReadOnlyDictionary<Guid, User> users, Guid? id) =>
        id is { } key && users.GetValueOrDefault(key) is { } user ? $"{user.FirstName} {user.LastName}".Trim() : null;

    private static string DisplayStatus(ShipmentStatus status) => status switch
    {
        ShipmentStatus.PendingApproval => "Oczekuje na akceptację",
        ShipmentStatus.Approved => "Zaakceptowana",
        ShipmentStatus.Packed => "Spakowana",
        ShipmentStatus.Sent => "Wysłana",
        ShipmentStatus.InTransit => "W drodze",
        ShipmentStatus.Received => "Odebrana",
        ShipmentStatus.Cancelled => "Anulowana",
        _ => status.ToString()
    };
}
