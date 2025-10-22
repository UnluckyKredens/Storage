namespace MagazineAPIApplication.Modules.Locations;

public record LocationView(
    Guid Id,
    Guid WarehouseId,
    string WarehouseName,
    string LocationCode,
    string? Description);
