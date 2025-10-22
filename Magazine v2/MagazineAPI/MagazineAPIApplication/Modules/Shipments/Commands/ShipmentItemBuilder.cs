using MagazineAPIApplication.Common;
using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Repositories;

namespace MagazineAPIApplication.Modules.Shipments;

internal sealed class ShipmentItemBuilder(
    IRepository<Product> productRepository,
    IRepository<UnitOfMeasure> unitRepository)
{
    public async Task<List<ShipmentItem>> BuildAsync(
        IReadOnlyList<CreateShipmentItem> items,
        CancellationToken cancellationToken)
    {
        var resolved = new List<(Guid ProductId, string Barcode, decimal Quantity)>();
        foreach (var item in items)
        {
            var product = await ResolveProductAsync(item, cancellationToken);
            var unit = await unitRepository.FirstOrDefaultAsync(
                candidate => candidate.Id == product.UnitOfMeasureId, cancellationToken);
            QuantityRules.Ensure(item.Quantity, unit?.Symbol);
            resolved.Add((product.Id, ResolveShipmentBarcode(product, item.Barcode), item.Quantity));
        }

        var result = new List<ShipmentItem>();
        foreach (var group in resolved.GroupBy(item => item.ProductId))
        {
            var quantity = group.Sum(item => item.Quantity);
            if (quantity > QuantityRules.MaxQuantity)
                throw new CommandValidationException($"Ilość nie może przekraczać {QuantityRules.MaxQuantityText}.");

            result.Add(new ShipmentItem
            {
                Id = Guid.NewGuid(),
                ProductId = group.Key,
                Barcode = group.First().Barcode,
                Quantity = quantity
            });
        }
        return result;
    }

    private async Task<Product> ResolveProductAsync(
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

        var barcode = item.Barcode?.Trim();
        if (string.IsNullOrWhiteSpace(barcode))
            throw new CommandValidationException("Podaj kod kreskowy albo wybierz produkt.");

        return await productRepository.FirstOrDefaultAsync(
            candidate => candidate.Barcode == barcode && candidate.IsActive,
            cancellationToken)
            ?? throw new CommandValidationException($"Nie znaleziono aktywnego produktu dla kodu {barcode}.");
    }

    private static string ResolveShipmentBarcode(Product product, string? barcode)
    {
        if (!string.IsNullOrWhiteSpace(product.Barcode)) return product.Barcode;
        if (!string.IsNullOrWhiteSpace(barcode)) return barcode.Trim();
        return product.Sku;
    }
}
