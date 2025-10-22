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

        var locations = await LoadLocationsAsync(command.Items, cancellationToken);
        var warehouseId = ResolveOperationWarehouseId(command, locations);
        await ValidateItemsAsync(command, warehouseId, locations, cancellationToken);
        var operation = await CreateOperationAsync(command, warehouseId, cancellationToken);

        var inventoryChanges = new List<InventoryChangedEvent>();
        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await operationRepository.AddAsync(operation, ct);

            foreach (var item in command.Items)
            {
                await ApplyItemAsync(operation, item, locations, inventoryChanges, ct);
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

    private async Task<Dictionary<Guid, Location>> LoadLocationsAsync(
        IReadOnlyList<CompleteWarehouseOperationItem> items, CancellationToken cancellationToken)
    {
        var locationIds = items.SelectMany(LocationIds).ToHashSet();
        var locations = await locationRepository.AllAsync(cancellationToken);
        return locations.Where(location => locationIds.Contains(location.Id))
            .ToDictionary(location => location.Id);
    }

    private static IEnumerable<Guid> LocationIds(CompleteWarehouseOperationItem item)
    {
        if (item.SourceLocationId is Guid source) yield return source;
        if (item.DestinationLocationId is Guid destination) yield return destination;
    }

    private async Task ValidateItemsAsync(
        CompleteWarehouseOperationCommand command, Guid operationWarehouseId,
        IReadOnlyDictionary<Guid, Location> locations, CancellationToken cancellationToken)
    {
        if (!warehouseContext.CanAccess(operationWarehouseId))
            throw new ForbiddenOperationException("Brak dostępu do magazynu dokumentu.");

        foreach (var item in command.Items)
        {
            var itemProduct = await productRepository.FirstOrDefaultAsync(
                    product => product.Id == item.ProductId && product.IsActive,
                    cancellationToken)
                ?? throw new CommandValidationException("Dokument zawiera nieaktywny albo nieistniejący produkt.");
            ValidateItem(command.Type, item, locations);
            var unitSymbol = (await unitRepository.FirstOrDefaultAsync(
                unit => unit.Id == itemProduct.UnitOfMeasureId, cancellationToken))?.Symbol;
            QuantityRules.Ensure(item.Quantity, unitSymbol, allowZero: true);
            if (item.TargetQuantity is { } targetQuantity)
                QuantityRules.Ensure(targetQuantity, unitSymbol, allowZero: true);

            // Nawet administrator nie może zaksięgować ZL między dwoma magazynami.
            foreach (var id in LocationIds(item))
            {
                if (!warehouseContext.CanAccess(locations[id].WarehouseId))
                    throw new ForbiddenOperationException("Brak dostępu do lokalizacji dokumentu.");
                if (locations[id].WarehouseId != operationWarehouseId)
                    throw new CommandValidationException("Wszystkie lokalizacje dokumentu wewnętrznego muszą należeć do jednego magazynu.");
            }
        }
    }

    private async Task<WarehouseOperation> CreateOperationAsync(
        CompleteWarehouseOperationCommand command, Guid operationWarehouseId, CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var number = await numberGenerator.GenerateAsync(
            operationWarehouseId,
            DocumentType(command.Type),
            now,
            cancellationToken);

        return new WarehouseOperation
        {
            Id = Guid.NewGuid(),
            Number = number,
            Type = command.Type,
            Status = WarehouseOperationStatus.Completed,
            WarehouseId = operationWarehouseId,
            CreatedByUserId = currentUser.UserId,
            CreatedOnUtc = now,
            CompletedByUserId = currentUser.UserId,
            CompletedOnUtc = now,
            Notes = command.Notes,
            Items = command.Items.Select(item => new WarehouseOperationItem
            {
                Id = Guid.NewGuid(),
                ProductId = item.ProductId,
                SourceLocationId = item.SourceLocationId,
                DestinationLocationId = item.DestinationLocationId,
                Quantity = item.Quantity,
                TargetQuantity = item.TargetQuantity
            }).ToList()
        };
    }

    private async Task ApplyItemAsync(
        WarehouseOperation operation,
        CompleteWarehouseOperationItem item,
        IReadOnlyDictionary<Guid, Location> locations,
        List<InventoryChangedEvent> inventoryChanges,
        CancellationToken cancellationToken)
    {
        switch (operation.Type)
        {
            case WarehouseOperationType.InternalReceipt:
                await ApplyReceiptAsync(operation, item, locations[item.DestinationLocationId!.Value], inventoryChanges, cancellationToken);
                break;
            case WarehouseOperationType.InternalIssue:
                await ApplyIssueAsync(operation, item, locations[item.SourceLocationId!.Value], inventoryChanges, cancellationToken);
                break;
            case WarehouseOperationType.InternalTransfer:
                await ApplyTransferAsync(
                    operation,
                    item,
                    locations[item.SourceLocationId!.Value],
                    locations[item.DestinationLocationId!.Value],
                    inventoryChanges,
                    cancellationToken);
                break;
            case WarehouseOperationType.Correction:
            case WarehouseOperationType.InventoryCount:
                await ApplyTargetQuantityAsync(operation, item, locations[item.SourceLocationId!.Value], inventoryChanges, cancellationToken);
                break;
            default:
                throw new CommandValidationException("Nieobsługiwany typ dokumentu magazynowego.");
        }
    }

    private async Task ApplyReceiptAsync(
        WarehouseOperation operation,
        CompleteWarehouseOperationItem item,
        Location destinationLocation,
        List<InventoryChangedEvent> inventoryChanges,
        CancellationToken cancellationToken)
    {
        var inventory = await GetOrCreateInventoryAsync(item.ProductId, destinationLocation.Id, cancellationToken);
        await ApplyMovementAsync(operation, inventory, destinationLocation, StockMovementType.InternalReceipt,
            item.Quantity, "Przyjęcie wewnętrzne PZ.", inventoryChanges, cancellationToken);
    }

    private async Task ApplyIssueAsync(
        WarehouseOperation operation,
        CompleteWarehouseOperationItem item,
        Location sourceLocation,
        List<InventoryChangedEvent> inventoryChanges,
        CancellationToken cancellationToken)
    {
        var inventory = await GetExistingInventoryAsync(item.ProductId, sourceLocation.Id, cancellationToken);
        if (inventory.FreeQuantity < item.Quantity)
            throw new CommandValidationException("Brak wystarczającej dostępnej ilości dla RW.");
        await ApplyMovementAsync(operation, inventory, sourceLocation, StockMovementType.InternalIssue,
            -item.Quantity, "Rozchód wewnętrzny RW.", inventoryChanges, cancellationToken);
    }

    private async Task ApplyTransferAsync(
        WarehouseOperation operation,
        CompleteWarehouseOperationItem item,
        Location sourceLocation,
        Location destinationLocation,
        List<InventoryChangedEvent> inventoryChanges,
        CancellationToken cancellationToken)
    {
        var sourceInventory = await GetExistingInventoryAsync(item.ProductId, sourceLocation.Id, cancellationToken);
        if (sourceInventory.FreeQuantity < item.Quantity)
            throw new CommandValidationException("Brak wystarczającej dostępnej ilości dla ZL.");

        await ApplyMovementAsync(operation, sourceInventory, sourceLocation, StockMovementType.InternalTransferOut,
            -item.Quantity, "Wydanie ZL z lokalizacji źródłowej.", inventoryChanges, cancellationToken);

        var destinationInventory = await GetOrCreateInventoryAsync(item.ProductId, destinationLocation.Id, cancellationToken);
        await ApplyMovementAsync(operation, destinationInventory, destinationLocation, StockMovementType.InternalTransferIn,
            item.Quantity, "Przyjęcie ZL do lokalizacji docelowej.", inventoryChanges, cancellationToken);
    }

    private async Task ApplyTargetQuantityAsync(
        WarehouseOperation operation,
        CompleteWarehouseOperationItem item,
        Location location,
        List<InventoryChangedEvent> inventoryChanges,
        CancellationToken cancellationToken)
    {
        var inventory = await GetOrCreateInventoryAsync(item.ProductId, location.Id, cancellationToken);
        var targetQuantity = item.TargetQuantity!.Value;
        if (targetQuantity < inventory.ReservedQuantity)
            throw new CommandValidationException("Docelowa ilość nie może być niższa niż aktywne rezerwacje.");

        // KOR i INV podają końcowy stan, a księga ruchów zapisuje różnicę.
        var isCount = operation.Type == WarehouseOperationType.InventoryCount;
        await ApplyMovementAsync(operation, inventory, location,
            isCount ? StockMovementType.InventoryCount : StockMovementType.Correction,
            targetQuantity - inventory.Quantity, isCount ? "Inwentaryzacja stanu." : "Korekta stanu.",
            inventoryChanges, cancellationToken);
    }

    private async Task<Inventory> GetExistingInventoryAsync(Guid productId, Guid locationId, CancellationToken cancellationToken)
    {
        return await inventoryRepository.FirstOrDefaultAsync(
            inventory => inventory.ProductId == productId && inventory.LocationId == locationId,
            cancellationToken)
            ?? throw new CommandValidationException("Nie znaleziono stanu magazynowego dla wskazanej pozycji.");
    }

    private async Task<Inventory> GetOrCreateInventoryAsync(Guid productId, Guid locationId, CancellationToken cancellationToken)
    {
        var inventory = await inventoryRepository.FirstOrDefaultAsync(
            candidate => candidate.ProductId == productId && candidate.LocationId == locationId,
            cancellationToken);
        if (inventory is not null) return inventory;

        inventory = new Inventory
        {
            Id = Guid.NewGuid(),
            ProductId = productId,
            LocationId = locationId,
            Quantity = 0,
            ReservedQuantity = 0
        };
        await inventoryRepository.AddAsync(inventory, cancellationToken);
        return inventory;
    }

    private async Task ApplyMovementAsync(
        WarehouseOperation operation,
        Inventory inventory,
        Location location,
        StockMovementType type,
        decimal quantityChange,
        string notes,
        List<InventoryChangedEvent> inventoryChanges,
        CancellationToken cancellationToken)
    {
        // Dokument wewnętrzny zmienia stan, ale nie zużywa rezerwacji.
        var quantityBefore = inventory.Quantity;
        var reservedBefore = inventory.ReservedQuantity;
        inventory.Quantity += quantityChange;
        await inventoryRepository.UpdateAsync(inventory, cancellationToken);

        await publisher.Publish(
            new StockMovementRecordedEvent(
                location.WarehouseId,
                inventory.LocationId,
                inventory.ProductId,
                inventory.Id,
                type,
                quantityBefore,
                quantityChange,
                inventory.Quantity,
                reservedBefore,
                0,
                inventory.ReservedQuantity,
                "WarehouseOperation",
                operation.Id,
                operation.Number,
                notes),
            cancellationToken);
        inventoryChanges.Add(ToInventoryChangedEvent(inventory, quantityChange));
    }

    private static InventoryChangedEvent ToInventoryChangedEvent(Inventory inventory, decimal quantityChange)
    {
        return new InventoryChangedEvent(
            inventory.ProductId,
            inventory.LocationId,
            inventory.Quantity,
            inventory.ReservedQuantity,
            inventory.Id,
            quantityChange);
    }

    private static Guid ResolveOperationWarehouseId(
        CompleteWarehouseOperationCommand command,
        IReadOnlyDictionary<Guid, Location> locations)
    {
        var firstItem = command.Items.First();
        var locationId = command.Type switch
        {
            WarehouseOperationType.InternalReceipt => firstItem.DestinationLocationId,
            WarehouseOperationType.InternalIssue => firstItem.SourceLocationId,
            WarehouseOperationType.InternalTransfer => firstItem.SourceLocationId,
            WarehouseOperationType.Correction => firstItem.SourceLocationId,
            WarehouseOperationType.InventoryCount => firstItem.SourceLocationId,
            _ => null
        };

        if (locationId is { } id && locations.TryGetValue(id, out var location))
            return location.WarehouseId;
        return command.WarehouseId
            ?? throw new CommandValidationException("Nie można ustalić magazynu dokumentu.");
    }

    private static void ValidateItem(
        WarehouseOperationType type,
        CompleteWarehouseOperationItem item,
        IReadOnlyDictionary<Guid, Location> locations)
    {
        if (item.Quantity < 0)
            throw new CommandValidationException("Ilość nie może być ujemna.");
        if (item.SourceLocationId is { } sourceId && !locations.ContainsKey(sourceId))
            throw new CommandValidationException("Lokalizacja źródłowa nie istnieje.");
        if (item.DestinationLocationId is { } destinationId && !locations.ContainsKey(destinationId))
            throw new CommandValidationException("Lokalizacja docelowa nie istnieje.");

        switch (type)
        {
            case WarehouseOperationType.InternalReceipt:
                if (item.DestinationLocationId is null || item.Quantity <= 0)
                    throw new CommandValidationException("PZ wymaga lokalizacji docelowej i ilości większej od zera.");
                break;
            case WarehouseOperationType.InternalIssue:
                if (item.SourceLocationId is null || item.Quantity <= 0)
                    throw new CommandValidationException("RW wymaga lokalizacji źródłowej i ilości większej od zera.");
                break;
            case WarehouseOperationType.InternalTransfer:
                if (item.SourceLocationId is null || item.DestinationLocationId is null || item.Quantity <= 0)
                    throw new CommandValidationException("ZL wymaga obu lokalizacji i ilości większej od zera.");
                if (item.SourceLocationId == item.DestinationLocationId)
                    throw new CommandValidationException("Lokalizacja źródłowa i docelowa ZL muszą być różne.");
                break;
            case WarehouseOperationType.Correction:
            case WarehouseOperationType.InventoryCount:
                if (item.SourceLocationId is null || item.TargetQuantity is null || item.TargetQuantity < 0)
                    throw new CommandValidationException("Korekta i inwentaryzacja wymagają lokalizacji oraz nieujemnej ilości docelowej.");
                break;
            default:
                throw new CommandValidationException("Nieobsługiwany typ dokumentu magazynowego.");
        }
    }

    private static string DocumentType(WarehouseOperationType type) => type switch
    {
        WarehouseOperationType.InternalReceipt => "PZ",
        WarehouseOperationType.InternalIssue => "RW",
        WarehouseOperationType.InternalTransfer => "ZL",
        WarehouseOperationType.Correction => "KOR",
        WarehouseOperationType.InventoryCount => "INV",
        _ => "MAG"
    };
}
