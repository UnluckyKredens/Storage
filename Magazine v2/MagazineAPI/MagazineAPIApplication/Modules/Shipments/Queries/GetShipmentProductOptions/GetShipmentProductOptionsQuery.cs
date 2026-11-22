using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

/// <summary>Lista aktywnych produktów do wyboru w prośbie o wysyłkę (bez stanów, jednym zapytaniem).</summary>
public sealed record GetShipmentProductOptionsQuery : IQuery<IReadOnlyList<ShipmentProductOptionView>>;

public sealed record ShipmentProductOptionView(Guid ProductId, string Name, string Sku, string Barcode, string? UnitSymbol);
