using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record CancelShipmentCommand(Guid ShipmentId) : ICommand<bool>;
