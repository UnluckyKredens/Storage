using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record GetShipmentByIdentifierQuery(string Identifier) : IQuery<ShipmentView>;
