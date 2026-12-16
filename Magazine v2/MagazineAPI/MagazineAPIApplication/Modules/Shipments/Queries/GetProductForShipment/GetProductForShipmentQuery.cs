using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record GetProductForShipmentQuery(Guid ProductId) : IQuery<ShipmentProductView>;
