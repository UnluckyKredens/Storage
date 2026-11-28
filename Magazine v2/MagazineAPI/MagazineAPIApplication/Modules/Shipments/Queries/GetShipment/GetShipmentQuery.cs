using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record GetShipmentQuery(Guid ShipmentId) : IQuery<ShipmentView>;
