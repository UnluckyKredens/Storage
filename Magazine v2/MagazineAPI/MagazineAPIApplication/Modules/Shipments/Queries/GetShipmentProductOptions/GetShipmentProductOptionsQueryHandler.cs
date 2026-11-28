using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Repositories;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace MagazineAPIApplication.Modules.Shipments;

public class GetShipmentProductOptionsQueryHandler(IRepository<Product> productRepository)
    : IQueryHandler<GetShipmentProductOptionsQuery, IReadOnlyList<ShipmentProductOptionView>>
{
    public async ValueTask<IReadOnlyList<ShipmentProductOptionView>> Handle(
        GetShipmentProductOptionsQuery query, CancellationToken cancellationToken)
    {
        return await productRepository.Query()
            .Where(product => product.IsActive)
            .OrderBy(product => product.Name)
            .Select(product => new ShipmentProductOptionView(
                product.Id, product.Name, product.Sku, product.Barcode ?? product.Sku, product.UnitOfMeasure.Symbol, product.UnitOfMeasure.AllowsFraction))
            .ToArrayAsync(cancellationToken);
    }
}
