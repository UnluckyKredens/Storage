using MagazineAPIApplication.Common.Security;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Repositories;
using Mediator;

namespace MagazineAPIApplication.Modules.Warehouses;

public class GetWarehousesQueryHandler(
    IRepository<Warehouse> repository,
    IWarehouseContext warehouseContext)
    : IQueryHandler<GetWarehousesQuery, IReadOnlyList<WarehouseView>>
{
    public async ValueTask<IReadOnlyList<WarehouseView>> Handle(GetWarehousesQuery query, CancellationToken cancellationToken)
    {
        warehouseContext.EnsureWarehouseAssignedOrAdmin();
        var items = warehouseContext.IsAdministrator
            ? await repository.AllAsync(cancellationToken)
            : await repository.FilterByAsync(
                warehouse => warehouse.Id == warehouseContext.WarehouseId,
                cancellationToken);
        return items.Select(WarehouseMapper.ToView).ToArray();
    }
}
