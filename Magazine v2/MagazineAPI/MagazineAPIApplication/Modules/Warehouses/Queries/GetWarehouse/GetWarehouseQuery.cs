using Mediator;

namespace MagazineAPIApplication.Modules.Warehouses;

public record GetWarehouseQuery(Guid Id) : IQuery<WarehouseView>;
