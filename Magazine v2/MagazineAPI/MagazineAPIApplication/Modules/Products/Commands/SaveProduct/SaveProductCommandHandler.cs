using MagazineAPIApplication.Common;
using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Repositories;
using Mediator;

namespace MagazineAPIApplication.Modules.Products;

public class SaveProductCommandHandler(
    IRepository<Product> productRepository,
    IRepository<Category> categoryRepository,
    IRepository<UnitOfMeasure> unitRepository) : ICommandHandler<SaveProductCommand, Guid>
{
    public async ValueTask<Guid> Handle(SaveProductCommand command, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(command.Name) || string.IsNullOrWhiteSpace(command.Sku))
            throw new CommandValidationException("Nazwa i SKU produktu są wymagane.");
        if (command.PurchasePrice < 0 || command.SalePrice < 0)
            throw new CommandValidationException("Ceny nie mogą być ujemne.");
        if (command.MinimumQuantity < 0 || (command.OptimumQuantity is not null && command.OptimumQuantity < command.MinimumQuantity))
            throw new CommandValidationException("Progi minimum i optimum muszą być spójne.");
        if (await categoryRepository.FirstOrDefaultAsync(x => x.Id == command.CategoryId, cancellationToken) is null)
            throw new CommandValidationException("Kategoria nie istnieje.");
        var unit = await unitRepository.FirstOrDefaultAsync(x => x.Id == command.UnitOfMeasureId, cancellationToken)
            ?? throw new CommandValidationException("Jednostka miary nie istnieje.");
        QuantityRules.Ensure(command.MinimumQuantity, unit.AllowsFraction, allowZero: true);
        if (command.OptimumQuantity is { } optimum)
            QuantityRules.Ensure(optimum, unit.AllowsFraction, allowZero: true);

        var sku = command.Sku.Trim();
        var skuOwner = await productRepository.FirstOrDefaultAsync(x => x.Sku == sku, cancellationToken);
        if (skuOwner is not null && skuOwner.Id != command.ProductId)
            throw new ResourceConflictException("Produkt z takim SKU już istnieje.");
        var barcode = string.IsNullOrWhiteSpace(command.Barcode) ? null : command.Barcode.Trim();
        if (barcode is not null)
        {
            var barcodeOwner = await productRepository.FirstOrDefaultAsync(x => x.Barcode == barcode, cancellationToken);
            if (barcodeOwner is not null && barcodeOwner.Id != command.ProductId)
                throw new ResourceConflictException("Produkt z takim kodem kreskowym już istnieje.");
        }

        Product product;
        if (command.ProductId is null)
        {
            product = new Product { Id = Guid.NewGuid() };
            Assign(product, command, sku);
            await productRepository.AddAsync(product, cancellationToken);
        }
        else
        {
            product = await productRepository.FirstOrDefaultAsync(x => x.Id == command.ProductId, cancellationToken)
                ?? throw new ResourceNotFoundException("Produkt nie został znaleziony.");
            Assign(product, command, sku);
            await productRepository.UpdateAsync(product, cancellationToken);
        }

        return product.Id;
    }

    private static void Assign(Product product, SaveProductCommand command, string sku)
    {
        product.Name = command.Name.Trim();
        product.Sku = sku;
        product.Barcode = string.IsNullOrWhiteSpace(command.Barcode) ? null : command.Barcode.Trim();
        product.Description = command.Description?.Trim();
        product.ImageUrl = command.ImageUrl?.Trim();
        product.CategoryId = command.CategoryId;
        product.UnitOfMeasureId = command.UnitOfMeasureId;
        product.PurchasePrice = command.PurchasePrice;
        product.SalePrice = command.SalePrice;
        product.MinimumQuantity = command.MinimumQuantity;
        product.OptimumQuantity = command.OptimumQuantity;
        product.IsActive = command.IsActive;
    }
}
