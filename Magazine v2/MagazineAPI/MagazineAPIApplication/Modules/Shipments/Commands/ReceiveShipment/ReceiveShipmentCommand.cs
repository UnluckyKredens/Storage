using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record ReceiveShipmentCommand(
    Guid ShipmentId,
    IReadOnlyCollection<Guid> CheckedItemIds,
    string? Notes) : ICommand<bool>;
