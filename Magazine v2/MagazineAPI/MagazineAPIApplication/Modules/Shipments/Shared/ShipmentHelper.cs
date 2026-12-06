using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Repositories;

namespace MagazineAPIApplication.Modules.Shipments;

public static class ShipmentHelper
{
    public static async Task<Product> ResolveProductAsync(
        IRepository<Product> productRepository,
        CreateShipmentItem item,
        CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(item.Barcode) &&
            item.ProductId is { } selectedProductId &&
            selectedProductId != Guid.Empty)
            throw new CommandValidationException("Podaj kod kreskowy albo wybierz produkt, nie oba naraz.");

        if (item.ProductId is { } productId && productId != Guid.Empty)
        {
            return await productRepository.FirstOrDefaultAsync(
                candidate => candidate.Id == productId && candidate.IsActive,
                cancellationToken)
                ?? throw new CommandValidationException("Nie znaleziono aktywnego produktu.");
        }

        var barcode = NormalizeBarcode(item.Barcode);
        if (string.IsNullOrWhiteSpace(barcode))
            throw new CommandValidationException("Podaj kod kreskowy albo wybierz produkt.");

        return await productRepository.FirstOrDefaultAsync(
            candidate => candidate.Barcode == barcode && candidate.IsActive,
            cancellationToken)
            ?? throw new CommandValidationException($"Nie znaleziono aktywnego produktu dla kodu {barcode}.");
    }

    public static async Task<Warehouse> FindSourceWarehouseAsync(
        IRepository<Warehouse> warehouseRepository,
        IRepository<Location> locationRepository,
        IRepository<Inventory> inventoryRepository,
        Guid destinationWarehouseId,
        IReadOnlyList<RequestedShipmentItem> requestedItems,
        CancellationToken cancellationToken)
    {
        var allWarehouses = await warehouseRepository.AllAsync(cancellationToken);
        var hub = allWarehouses.FirstOrDefault(warehouse => warehouse.IsHub);
        var warehouses = allWarehouses
            .Where(warehouse => warehouse.Id != destinationWarehouseId)
            .Where(warehouse => hub is null || hub.Id == destinationWarehouseId || warehouse.Id == hub.Id)
            .OrderBy(warehouse => warehouse.Name)
            .ToArray();
        var locations = await locationRepository.AllAsync(cancellationToken);

        var productIds = requestedItems
            .Select(item => item.Product.Id)
            .ToHashSet();
        var requestedProductIds = productIds.ToArray();
        var inventories = await inventoryRepository.FilterByAsync(
            inventory => requestedProductIds.Contains(inventory.ProductId),
            cancellationToken);
        var warehouseByLocationId = locations.ToDictionary(
            location => location.Id,
            location => location.WarehouseId);

        var availableByWarehouseAndProduct = inventories
            .Where(inventory => productIds.Contains(inventory.ProductId))
            .Where(inventory => warehouseByLocationId.ContainsKey(inventory.LocationId))
            .GroupBy(inventory => new
            {
                WarehouseId = warehouseByLocationId[inventory.LocationId],
                inventory.ProductId
            })
            .ToDictionary(
                group => (group.Key.WarehouseId, group.Key.ProductId),
                group => group.Sum(inventory => inventory.AvailableQuantity));

        if (hub is not null && hub.Id != destinationWarehouseId)
            return hub;

        var sourceWarehouse = warehouses
            .Select(warehouse => new
            {
                Warehouse = warehouse,
                TotalAvailable = requestedItems.Sum(item =>
                    availableByWarehouseAndProduct.GetValueOrDefault(
                        (warehouse.Id, item.Product.Id)))
            })
            .Where(candidate => requestedItems.All(item =>
                availableByWarehouseAndProduct.GetValueOrDefault(
                    (candidate.Warehouse.Id, item.Product.Id)) >= item.Quantity))
            .OrderByDescending(candidate => candidate.TotalAvailable)
            .ThenBy(candidate => candidate.Warehouse.Name)
            .Select(candidate => candidate.Warehouse)
            .FirstOrDefault();

        return sourceWarehouse
            ?? throw new CommandValidationException(hub is not null && hub.Id != destinationWarehouseId
                ? $"Magazyn przeładunkowy „{hub.Name}” nie ma pełnego zapotrzebowania. Zmniejsz ilości albo zamów towar w magazynie przeładunkowym."
                : "Nie znaleziono magazynu z pełnym zapotrzebowaniem dla tej prośby.");
    }

    public static string ResolveShipmentBarcode(Product product, string? barcode)
    {
        if (!string.IsNullOrWhiteSpace(product.Barcode)) return product.Barcode;
        if (!string.IsNullOrWhiteSpace(barcode)) return barcode.Trim();
        return product.Sku;
    }

    public static string NormalizeBarcode(string? barcode) => barcode?.Trim() ?? string.Empty;
}
