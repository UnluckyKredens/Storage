using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record PackShipmentCommand(Guid ShipmentId) : ICommand<bool>;
