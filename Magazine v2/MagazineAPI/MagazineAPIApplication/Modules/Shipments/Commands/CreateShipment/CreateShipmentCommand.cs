using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record CreateShipmentCommand(
    Guid DestinationWarehouseId,
    IReadOnlyList<CreateShipmentItem> Items) : ICommand<Guid>;

public record CreateShipmentItem(string? Barcode, Guid? ProductId, decimal Quantity);
