using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record DispatchShipmentCommand(Guid ShipmentId) : ICommand<bool>;
