namespace MagazineAPIApplication.Modules.Shipments;

public record ShipmentItemView(
    Guid Id,
    Guid ProductId,
    string ProductName,
    string Sku,
    string Barcode,
    decimal Quantity,
    string UnitSymbol);
