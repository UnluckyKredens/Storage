using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public record GetProductByBarcodeQuery(string Barcode) : IQuery<ShipmentProductView>;
