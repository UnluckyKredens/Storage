using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIApplication.Common.Security;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Repositories;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace MagazineAPIApplication.Modules.Shipments;

public class GetShipmentByIdentifierQueryHandler(
    IRepository<Shipment> shipmentRepository,
    IRepository<ShipmentItem> shipmentItemRepository,
    IRepository<Product> productRepository,
    IRepository<Warehouse> warehouseRepository,
    IRepository<User> userRepository,
    IWarehouseContext warehouseContext) : IQueryHandler<GetShipmentByIdentifierQuery, ShipmentView>
{
    public async ValueTask<ShipmentView> Handle(
        GetShipmentByIdentifierQuery query,
        CancellationToken cancellationToken)
    {
        var identifier = query.Identifier.Trim();
        if (string.IsNullOrWhiteSpace(identifier))
            throw new CommandValidationException("Zeskanuj albo wpisz identyfikator wysyłki.");

        var shipment = Guid.TryParse(identifier, out var shipmentId)
            ? await shipmentRepository.FirstOrDefaultAsync(
                item => item.Id == shipmentId,
                cancellationToken)
            : await shipmentRepository.FirstOrDefaultAsync(
                item => item.Number == identifier,
                cancellationToken);

        if (shipment is null)
            throw new ResourceNotFoundException("Wysyłka nie została znaleziona.");

        if (!warehouseContext.CanAccess(shipment.DestinationWarehouseId))
            throw new ForbiddenOperationException("Brak dostępu do magazynu docelowego tej wysyłki.");

        shipment.Items = (await shipmentItemRepository.FilterByAsync(
                item => item.ShipmentId == shipment.Id,
                cancellationToken))
            .ToList();
        var productIds = shipment.Items.Select(item => item.ProductId).ToArray();
        var products = await productRepository.Query()
            .Include(product => product.UnitOfMeasure)
            .Where(product => productIds.Contains(product.Id))
            .ToDictionaryAsync(product => product.Id, cancellationToken);
        var warehouses = (await warehouseRepository.AllAsync(cancellationToken))
            .ToDictionary(warehouse => warehouse.Id);

        var userIds = ShipmentMapper.UserIds([shipment]);
        var users = (await userRepository.FilterByAsync(user => userIds.Contains(user.Id), cancellationToken))
            .ToDictionary(user => user.Id);

        return ShipmentMapper.ToView(shipment, warehouses, products, users);
    }
}
