using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record GetShipmentProductOptionsQuery : IQuery<IReadOnlyList<ShipmentProductOptionView>>;

public record ShipmentProductOptionView(Guid ProductId, string Name, string Sku, string Barcode, string? UnitSymbol, bool UnitAllowsFraction);
