using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record CreateShipmentRequestCommand(
    IReadOnlyList<CreateShipmentItem> Items) : ICommand<Guid>;
