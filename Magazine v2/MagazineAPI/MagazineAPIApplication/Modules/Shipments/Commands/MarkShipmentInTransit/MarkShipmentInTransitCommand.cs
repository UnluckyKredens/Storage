using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record MarkShipmentInTransitCommand(Guid ShipmentId) : ICommand<bool>;
