using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record ApproveShipmentCommand(Guid ShipmentId) : ICommand<bool>;
