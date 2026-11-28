namespace MagazineAPIApplication.Modules.Shipments;

public record ShipmentProductView(
    Guid ProductId,
    string Name,
    string Sku,
    string Barcode,
    decimal AvailableQuantity,
    string? UnitSymbol = null,
    bool UnitAllowsFraction = false);
