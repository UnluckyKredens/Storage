using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIApplication.Common.Security;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Repositories;
using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public class GetProductForShipmentQueryHandler(
    IRepository<Product> productRepository,
    IRepository<UnitOfMeasure> unitRepository,
    IRepository<Inventory> inventoryRepository,
    IRepository<Location> locationRepository,
    IWarehouseContext warehouseContext) : IQueryHandler<GetProductForShipmentQuery, ShipmentProductView>
{
    public async ValueTask<ShipmentProductView> Handle(
        GetProductForShipmentQuery query,
        CancellationToken cancellationToken)
    {
        var sourceWarehouseId = warehouseContext.WarehouseId
            ?? throw new CommandValidationException("Wybierz magazyn źródłowy.");

        var product = await productRepository.FirstOrDefaultAsync(
            candidate => candidate.Id == query.ProductId && candidate.IsActive,
            cancellationToken)
            ?? throw new ResourceNotFoundException("Nie znaleziono aktywnego produktu.");

        var sourceLocationIds = (await locationRepository.FilterByAsync(
                location => location.WarehouseId == sourceWarehouseId,
                cancellationToken))
            .Select(location => location.Id)
            .ToHashSet();

        var availableQuantity = (await inventoryRepository.FilterByAsync(
                inventory => inventory.ProductId == product.Id,
                cancellationToken))
            .Where(inventory => sourceLocationIds.Contains(inventory.LocationId))
            .Sum(inventory => inventory.AvailableQuantity);

        var unit = await unitRepository.FirstOrDefaultAsync(unit => unit.Id == product.UnitOfMeasureId, cancellationToken);
        return new ShipmentProductView(
            product.Id,
            product.Name,
            product.Sku,
            product.Barcode ?? product.Sku,
            availableQuantity,
            unit?.Symbol,
            unit?.AllowsFraction ?? false);
    }
}
