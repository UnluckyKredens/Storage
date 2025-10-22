using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record GetShipmentHistoryQuery(Guid ShipmentId) : IQuery<IReadOnlyList<ShipmentHistoryView>>;
