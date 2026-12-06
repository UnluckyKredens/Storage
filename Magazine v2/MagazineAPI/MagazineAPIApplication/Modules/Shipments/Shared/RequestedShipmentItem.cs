using MagazineAPIDomain.Entities;

namespace MagazineAPIApplication.Modules.Shipments;

public record RequestedShipmentItem(Product Product, string Barcode, decimal Quantity);
