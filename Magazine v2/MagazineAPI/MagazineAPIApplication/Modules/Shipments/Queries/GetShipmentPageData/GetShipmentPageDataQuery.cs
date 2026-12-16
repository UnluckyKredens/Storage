using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record GetShipmentPageDataQuery() : IQuery<ShipmentPageDataView>;
