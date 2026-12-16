using Mediator;

namespace MagazineAPIApplication.Modules.Warehouses;

public record GetWarehousesQuery() : IQuery<IReadOnlyList<WarehouseView>>;
