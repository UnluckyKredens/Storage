using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Enums;
using MagazineAPIDomain.Repositories;
using MagazineAPIEvent.Request;
using Mediator;

namespace MagazineAPIApplication.Modules.Shipments;

public class ShipmentDispatchHelper(
    IRepository<Inventory> inventoryRepository,
    IRepository<Location> locationRepository,
    IRepository<StockReservation> reservationRepository,
    IPublisher publisher)
{
    public async Task ConsumeReservationsAsync(
        Shipment shipment,
        IReadOnlyList<ShipmentItem> items,
        IReadOnlyList<StockReservation> activeReservations,
        CancellationToken cancellationToken)
    {
            foreach (var item in items)
            {
                var reserved = activeReservations
                    .Where(reservation => reservation.SourceItemId == item.Id)
                    .Sum(reservation => reservation.Quantity - reservation.ReleasedQuantity);
                if (reserved < item.Quantity)
                    throw new CommandValidationException($"Rezerwacja dla kodu {item.Barcode} nie pokrywa ilości wysyłki.");
            }

            foreach (var reservation in activeReservations)
            {
                var take = reservation.Quantity - reservation.ReleasedQuantity;
                if (take <= 0) continue;
                var inventory = await inventoryRepository.FirstOrDefaultAsync(
                    candidate => candidate.Id == reservation.InventoryId,
                    cancellationToken)
                    ?? throw new CommandValidationException("Nie znaleziono stanu powiązanego z rezerwacją.");
                if (inventory.Quantity < take || inventory.ReservedQuantity < take)
                    throw new CommandValidationException("Stan magazynowy jest niższy niż aktywna rezerwacja.");

                var quantityBefore = inventory.Quantity;
                var reservedQuantityBefore = inventory.ReservedQuantity;
                inventory.Quantity -= take;
                inventory.ReservedQuantity -= take;
                await inventoryRepository.UpdateAsync(inventory, cancellationToken);

                reservation.ReleasedQuantity = reservation.Quantity;
                reservation.Status = StockReservationStatus.Consumed;
                reservation.ClosedOnUtc = DateTime.UtcNow;
                await reservationRepository.UpdateAsync(reservation, cancellationToken);
                await publisher.Publish(new InventoryChangedEvent(inventory.ProductId, inventory.LocationId,
                    inventory.Quantity, inventory.ReservedQuantity, inventory.Id, -take), cancellationToken);

                await publisher.Publish(
                    new StockMovementRecordedEvent(
                        reservation.WarehouseId,
                        inventory.LocationId,
                        inventory.ProductId,
                        inventory.Id,
                        StockMovementType.TransferOut,
                        quantityBefore,
                        -take,
                        inventory.Quantity,
                        reservedQuantityBefore,
                        -take,
                        inventory.ReservedQuantity,
                        "Shipment",
                        shipment.Id,
                        shipment.Number,
                        "Wysłanie towaru z rezerwacji."),
                    cancellationToken);
            }
    }

    public async Task ConsumeAvailableStockAsync(
        Shipment shipment,
        IReadOnlyList<ShipmentItem> items,
        CancellationToken cancellationToken)
    {
        var sourceLocations = await locationRepository.FilterByAsync(
            location => location.WarehouseId == shipment.SourceWarehouseId,
            cancellationToken);
        var sourceLocationIds = sourceLocations
            .OrderBy(location => location.LocationCode)
            .Select(location => location.Id)
            .ToHashSet();

        foreach (var item in items)
        {
            var inventories = (await inventoryRepository.FilterByAsync(
                    inventory => inventory.ProductId == item.ProductId,
                    cancellationToken))
                .Where(inventory => sourceLocationIds.Contains(inventory.LocationId))
                .OrderBy(inventory => sourceLocations.First(location => location.Id == inventory.LocationId).LocationCode)
                .ToList();

            var available = inventories.Sum(inventory => inventory.FreeQuantity);
            if (available < item.Quantity)
                throw new CommandValidationException($"Brak wystarczającej ilości dla kodu {item.Barcode}.");

            var remaining = item.Quantity;
            foreach (var inventory in inventories)
            {
                if (remaining <= 0) break;
                var take = Math.Min(inventory.FreeQuantity, remaining);
                if (take <= 0) continue;

                var quantityBefore = inventory.Quantity;
                var reservedQuantityBefore = inventory.ReservedQuantity;
                inventory.Quantity -= take;
                remaining -= take;
                await inventoryRepository.UpdateAsync(inventory, cancellationToken);
                await publisher.Publish(new InventoryChangedEvent(inventory.ProductId, inventory.LocationId,
                    inventory.Quantity, inventory.ReservedQuantity, inventory.Id, -take), cancellationToken);

                var movementLocation = sourceLocations.First(location => location.Id == inventory.LocationId);
                await publisher.Publish(
                    new StockMovementRecordedEvent(
                        movementLocation.WarehouseId,
                        inventory.LocationId,
                        inventory.ProductId,
                        inventory.Id,
                        StockMovementType.TransferOut,
                        quantityBefore,
                        -take,
                        inventory.Quantity,
                        reservedQuantityBefore,
                        0,
                        inventory.ReservedQuantity,
                        "Shipment",
                        shipment.Id,
                        shipment.Number,
                        "Wysłanie starszej wysyłki bez rezerwacji."),
                    cancellationToken);
            }
        }
    }
}
