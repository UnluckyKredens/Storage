using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIApplication.Common.Security;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Repositories;
using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public class GetProductByBarcodeQueryHandler(
    IRepository<Product> productRepository,
    IRepository<UnitOfMeasure> unitRepository,
    IRepository<Inventory> inventoryRepository,
    IRepository<Location> locationRepository,
    IWarehouseContext warehouseContext) : IQueryHandler<GetProductByBarcodeQuery, ShipmentProductView>
{
    public async ValueTask<ShipmentProductView> Handle(GetProductByBarcodeQuery query, CancellationToken cancellationToken)
    {
        var sourceWarehouseId = warehouseContext.WarehouseId
            ?? throw new CommandValidationException("Wybierz magazyn źródłowy.");
        var barcode = query.Barcode.Trim();
        if (string.IsNullOrWhiteSpace(barcode))
            throw new CommandValidationException("Kod kreskowy jest wymagany.");

        var product = await productRepository.FirstOrDefaultAsync(
            candidate => candidate.Barcode == barcode && candidate.IsActive,
            cancellationToken)
            ?? throw new ResourceNotFoundException("Nie znaleziono aktywnego produktu z podanym kodem.");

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
            barcode,
            availableQuantity,
            unit?.Symbol,
            unit?.AllowsFraction ?? false);
    }
}
