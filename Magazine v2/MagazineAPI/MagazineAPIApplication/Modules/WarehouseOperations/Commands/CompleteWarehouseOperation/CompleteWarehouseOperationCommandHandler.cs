using MagazineAPIApplication.Common;
using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIApplication.Common.Interfaces;
using MagazineAPIApplication.Common.Security;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Enums;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIApplication.Modules.WarehouseOperations;

public class CompleteWarehouseOperationCommandHandler(
    IRepository<WarehouseOperation> operationRepository,
    IRepository<Product> productRepository,
    IRepository<UnitOfMeasure> unitRepository,
    IRepository<Location> locationRepository,
    IRepository<Inventory> inventoryRepository,
    IWarehouseContext warehouseContext,
    ICurrentUser currentUser,
    IDocumentNumberGenerator numberGenerator,
    IUnitOfWork unitOfWork,
    IAuditLogWriter auditLogWriter,
    IPublisher publisher) : ICommandHandler<CompleteWarehouseOperationCommand, Guid>
{
    public async ValueTask<Guid> Handle(CompleteWarehouseOperationCommand command, CancellationToken cancellationToken)
    {
        await unitOfWork.LockAsync(StockLocks.Reservation, cancellationToken);
        if (command.Items.Count == 0)
            throw new CommandValidationException("Dodaj co najmniej jedną pozycję dokumentu.");

        var locationIds = command.Items
            .SelectMany(item => new[] { item.SourceLocationId, item.DestinationLocationId })
            .OfType<Guid>()
            .ToHashSet();
        var locations = (await locationRepository.AllAsync(cancellationToken))
            .Where(location => locationIds.Contains(location.Id))
            .ToDictionary(location => location.Id);
        var operationWarehouseId = WarehouseOperationHelper.ResolveOperationWarehouseId(command, locations);

        if (!warehouseContext.CanAccess(operationWarehouseId))
            throw new ForbiddenOperationException("Brak dostępu do magazynu dokumentu.");

        foreach (var item in command.Items)
        {
            var itemProduct = await productRepository.FirstOrDefaultAsync(
                    product => product.Id == item.ProductId && product.IsActive,
                    cancellationToken)
                ?? throw new CommandValidationException("Dokument zawiera nieaktywny albo nieistniejący produkt.");
            WarehouseOperationHelper.ValidateItem(command.Type, item, locations);
            var allowsFraction = (await unitRepository.FirstOrDefaultAsync(
                unit => unit.Id == itemProduct.UnitOfMeasureId, cancellationToken))?.AllowsFraction ?? false;
            QuantityRules.Ensure(item.Quantity, allowsFraction, allowZero: true);
            if (item.TargetQuantity is { } targetQuantity)
                QuantityRules.Ensure(targetQuantity, allowsFraction, allowZero: true);
            foreach (var id in new[] { item.SourceLocationId, item.DestinationLocationId }.OfType<Guid>())
            {
                if (!warehouseContext.CanAccess(locations[id].WarehouseId))
                    throw new ForbiddenOperationException("Brak dostępu do lokalizacji dokumentu.");
                if (locations[id].WarehouseId != operationWarehouseId)
                    throw new CommandValidationException("Wszystkie lokalizacje dokumentu wewnętrznego muszą należeć do jednego magazynu.");
            }
        }

        var now = DateTime.UtcNow;
        var number = await numberGenerator.GenerateAsync(
            operationWarehouseId,
            WarehouseOperationHelper.DocumentType(command.Type),
            now,
            cancellationToken);

        var operation = WarehouseOperationHelper.CreateOperation(command, number, operationWarehouseId, currentUser.UserId, now);

        var helper = new WarehouseOperationHelper(inventoryRepository, publisher);
        var inventoryChanges = new List<InventoryChangedEvent>();
        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await operationRepository.AddAsync(operation, ct);

            foreach (var item in command.Items)
            {
                await helper.ApplyItemAsync(command.Type, operation, item, locations, inventoryChanges, ct);
            }

            await auditLogWriter.RecordAsync(
                new AuditLogRecord(
                    "Complete",
                    nameof(WarehouseOperation),
                    operation.Id.ToString(),
                    $"Zaksięgowano dokument {operation.Number}."),
                ct);
        }, cancellationToken);

        foreach (var change in inventoryChanges)
        {
            await publisher.Publish(change, cancellationToken);
        }

        return operation.Id;
    }
}
