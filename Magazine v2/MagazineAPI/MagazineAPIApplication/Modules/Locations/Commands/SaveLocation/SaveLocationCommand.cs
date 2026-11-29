using Mediator;

namespace MagazineAPIApplication.Modules.Locations;

public record SaveLocationCommand(
    Guid? Id,
    Guid WarehouseId,
    string LocationCode,
    string? Description) : ICommand<LocationView>;
