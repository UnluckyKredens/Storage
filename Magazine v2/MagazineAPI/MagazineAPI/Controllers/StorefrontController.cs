using MagazineAPI.Authorization;
using MagazineAPIApplication.Common;
using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIApplication.Common.Interfaces;
using MagazineAPIApplication.Common.Security;
using MagazineAPIDomain.Authorization;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Enums;
using MagazineAPInfrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MagazineAPI.Services;
using MagazineAPIDomain.Repositories;
using Microsoft.AspNetCore.RateLimiting;
using System.Security.Cryptography;
using Mediator;
using MagazineAPIEvent.Request;

namespace MagazineAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StorefrontController(
    AppDbContext dbContext,
    IWarehouseContext warehouseContext,
    IDocumentNumberGenerator numberGenerator,
    IUnitOfWork unitOfWork,
    StorefrontOrderService orderService,
    IAuditLogWriter auditLogWriter,
    IPublisher publisher) : ControllerBase
{
    public record StorefrontProductResponse(
        Guid Id,
        string Name,
        string Sku,
        string? Barcode,
        string? Description,
        string? ImageUrl,
        decimal Price,
        decimal AvailableQuantity);

    public record StorefrontOrderRequest(
        string Name,
        string Email,
        string? Phone,
        string? DeliveryAddress,
        string? Notes,
        IReadOnlyList<StorefrontOrderItemRequest> Items);

    public record StorefrontOrderItemRequest(Guid ProductId, decimal Quantity);

    public record StorefrontOrderResponse(
        Guid Id,
        string Number,
        decimal TotalValue,
        Guid? AssignedWarehouseId,
        string AssignedWarehouseName,
        string TrackingToken);

    public record StorefrontTrackingResponse(
        Guid Id,
        string Number,
        string Status,
        string CurrentLocation,
        string Description,
        DateTime CreatedOnUtc,
        decimal TotalValue,
        IReadOnlyList<StorefrontTrackingItemResponse> Items,
        string? CarrierName = null,
        string? CarrierTrackingNumber = null);

    public record StorefrontTrackingItemResponse(
        string ProductName,
        string Sku,
        decimal Quantity,
        decimal UnitPrice,
        decimal TotalPrice);

    public record StorefrontPoolItemResponse(
        string ProductName,
        string Sku,
        decimal Quantity,
        decimal UnitPrice,
        decimal TotalPrice,
        decimal AvailableHere);

    public record StorefrontPoolOrderResponse(
        Guid Id,
        string Number,
        string Name,
        string? DeliveryAddress,
        string? Notes,
        DateTime CreatedOnUtc,
        decimal TotalValue,
        bool CanFulfil,
        IReadOnlyList<StorefrontPoolItemResponse> Items);

    public record ShipOrderRequest(string CarrierName, string? TrackingNumber);

    public record StorefrontOrderHistoryResponse(
        Guid Id,
        string Number,
        string Name,
        string Email,
        string? Phone,
        string? DeliveryAddress,
        string? Notes,
        string AssignedWarehouseName,
        string? AssignedWarehouseAddress,
        string? AssignedWarehouseTaxNumber,
        string Status,
        DateTime CreatedOnUtc,
        DateTime? AcceptedOnUtc,
        string? AcceptedBy,
        DateTime? PackedOnUtc,
        string? PackedBy,
        DateTime? ShippedOnUtc,
        string? ShippedBy,
        string? CarrierName,
        string? CarrierTrackingNumber,
        decimal TotalValue,
        IReadOnlyList<StorefrontTrackingItemResponse> Items);

    public record StorefrontPackingOrderResponse(
        Guid Id,
        string Number,
        string Name,
        string Email,
        string? Phone,
        string? DeliveryAddress,
        Guid? AssignedWarehouseId,
        string AssignedWarehouseName,
        string Status,
        string CurrentLocation,
        DateTime CreatedOnUtc,
        DateTime? AcceptedOnUtc,
        DateTime? CompletedOnUtc,
        decimal TotalValue,
        IReadOnlyList<StorefrontPackingOrderItemResponse> Items);

    public record StorefrontPackingOrderItemResponse(
        Guid Id,
        Guid ProductId,
        string ProductName,
        string Sku,
        decimal Quantity,
        decimal UnitPrice,
        decimal TotalPrice,
        decimal StockQuantity,
        IReadOnlyList<StorefrontPackingAllocationResponse> Allocations);

    public record StorefrontPackingAllocationResponse(
        string LocationCode,
        decimal Quantity,
        decimal ConsumedQuantity);

    [HttpGet("products")]
    public async Task<ActionResult<IReadOnlyList<StorefrontProductResponse>>> Products(CancellationToken ct)
    {
        var products = await dbContext.Products.AsNoTracking().Where(product => product.IsActive)
            .OrderBy(product => product.Name).ToArrayAsync(ct);
        var quantities = await dbContext.Inventory.AsNoTracking().Where(item => item.Product.IsActive)
            .GroupBy(item => new { item.ProductId, item.Location.WarehouseId })
            .Select(group => new { group.Key.ProductId, Quantity = group.Sum(item => item.AvailableQuantity) })
            .ToArrayAsync(ct);
        var available = new Dictionary<Guid, decimal>();
        foreach (var item in quantities)
        {
            if (!available.ContainsKey(item.ProductId) || item.Quantity > available[item.ProductId])
                available[item.ProductId] = item.Quantity;
        }
        return Ok(products.Select(product => new StorefrontProductResponse(product.Id, product.Name,
            product.Sku, product.Barcode, product.Description, product.ImageUrl, product.SalePrice,
            available.GetValueOrDefault(product.Id))).ToArray());
    }

    [HttpPost("orders")]
    [EnableRateLimiting("checkout")]
    public Task<ActionResult<StorefrontOrderResponse>> CreateOrder([FromBody] StorefrontOrderRequest request, CancellationToken ct)
        => InTransactionAsync<StorefrontOrderResponse>(async () =>
    {
        if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Email))
            throw new CommandValidationException("Podaj dane klienta.");
        if (request.Items.Count == 0) throw new CommandValidationException("Koszyk jest pusty.");
        if (request.Items.Any(item => item.Quantity <= 0))
            throw new CommandValidationException("Ilość musi być większa od zera.");
        await unitOfWork.LockAsync(StockLocks.Reservation, ct);

        // Ten sam produkt może wystąpić w koszyku kilka razy.
        var requestedItems = request.Items
            .GroupBy(item => item.ProductId)
            .Select(group => new StorefrontOrderItemRequest(group.Key, group.Sum(item => item.Quantity)))
            .OrderBy(item => item.ProductId)
            .ToArray();

        var products = await ValidateCartProductsAsync(requestedItems, ct);
        var warehouse = await SelectWarehouseAsync(requestedItems, ct)
            ?? throw new CommandValidationException("Brak jednego magazynu, który może spakować całe zamówienie.");
        var now = DateTime.UtcNow;
        var orderNumber = await GenerateOrderNumberAsync(warehouse.WarehouseId, now, ct);

        // Magazyn przydzielamy i rezerwujemy zapas dopiero przy przejęciu zamówienia.
        var order = new StorefrontOrder
        {
            Id = Guid.NewGuid(),
            Number = orderNumber,
            TrackingToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant(),
            Name = request.Name.Trim(),
            Email = request.Email.Trim().ToLowerInvariant(),
            Phone = request.Phone?.Trim(),
            DeliveryAddress = request.DeliveryAddress?.Trim(),
            Notes = request.Notes?.Trim(),
            CreatedOnUtc = now,
            AssignedWarehouseId = null,
            Status = StorefrontOrderStatus.New,
            Items = requestedItems.Select(item => new StorefrontOrderItem
            {
                Id = Guid.NewGuid(),
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                UnitPrice = products[item.ProductId].SalePrice
            }).ToList()
        };
        dbContext.StorefrontOrders.Add(order);
        await auditLogWriter.RecordAsync(new AuditLogRecord("Create", nameof(StorefrontOrder),
            order.Id.ToString(), $"Utworzono zamówienie {order.Number}."), ct);
        await dbContext.SaveChangesAsync(ct);
        return Created($"/api/Storefront/orders/{order.TrackingToken}/tracking", OrderResponse(order, string.Empty));
    }, ct);

    private async Task<Dictionary<Guid, Product>> ValidateCartProductsAsync(
        IReadOnlyCollection<StorefrontOrderItemRequest> items, CancellationToken ct)
    {
        var productIds = items.Select(item => item.ProductId).ToArray();
        var unitSymbols = await dbContext.Products.AsNoTracking()
            .Where(product => productIds.Contains(product.Id))
            .Select(product => new { ProductId = product.Id, product.UnitOfMeasure.Symbol })
            .ToDictionaryAsync(product => product.ProductId, product => product.Symbol, ct);

        foreach (var item in items)
            QuantityRules.Ensure(item.Quantity, unitSymbols.GetValueOrDefault(item.ProductId));

        var products = await dbContext.Products
            .Where(product => product.IsActive && productIds.Contains(product.Id))
            .ToDictionaryAsync(product => product.Id, ct);
        if (products.Count != items.Count)
            throw new CommandValidationException("Koszyk zawiera nieaktywny albo nieistniejący produkt.");

        return products;
    }

    private async Task<string> GenerateOrderNumberAsync(Guid fallbackWarehouseId, DateTime now, CancellationToken ct)
    {
        var hubId = await dbContext.Warehouses.AsNoTracking()
            .Where(warehouse => warehouse.IsHub)
            .Select(warehouse => (Guid?)warehouse.Id)
            .FirstOrDefaultAsync(ct);

        return await numberGenerator.GenerateAsync(hubId ?? fallbackWarehouseId, "SW", now, ct);
    }

    private static StorefrontOrderResponse OrderResponse(StorefrontOrder order, string warehouseName) => new(
        order.Id, order.Number, order.Items.Sum(item => item.Quantity * item.UnitPrice),
        order.AssignedWarehouseId, warehouseName, order.TrackingToken);

    [HttpGet("orders/packing")]
    [HasPermission(PermissionCodes.ShipmentsRead)]
    public async Task<ActionResult<IReadOnlyList<StorefrontPackingOrderResponse>>> PackingOrders(CancellationToken ct)
    {
        if (!warehouseContext.IsAdministrator && warehouseContext.WarehouseId is null)
            throw new ForbiddenOperationException("Użytkownik nie ma przypisanego magazynu.");
        var orders = await PackingOrderQuery()
            .Where(order => order.AssignedWarehouseId != null &&
                (order.Status == StorefrontOrderStatus.New || order.Status == StorefrontOrderStatus.Accepted))
            .OrderBy(order => order.CreatedOnUtc).ToArrayAsync(ct);

        var warehouseIds = orders.Select(order => order.AssignedWarehouseId).OfType<Guid>().Distinct().ToArray();
        var productIds = orders.SelectMany(order => order.Items).Select(item => item.ProductId).Distinct().ToArray();
        var stock = await dbContext.Inventory.AsNoTracking()
            .Where(item => warehouseIds.Contains(item.Location.WarehouseId) && productIds.Contains(item.ProductId))
            .GroupBy(item => new { item.Location.WarehouseId, item.ProductId })
            .Select(group => new { group.Key.WarehouseId, group.Key.ProductId, Quantity = group.Sum(item => item.Quantity) })
            .ToDictionaryAsync(row => (row.WarehouseId, row.ProductId), row => row.Quantity, ct);
        return Ok(orders.Select(order => ToPackingResponse(order, stock)).ToArray());
    }

    [HttpGet("orders/pool")]
    [HasPermission(PermissionCodes.ShipmentsApprove)]
    public async Task<ActionResult<IReadOnlyList<StorefrontPoolOrderResponse>>> Pool(CancellationToken ct)
    {
        var orders = await dbContext.StorefrontOrders.AsNoTracking()
            .Include(order => order.Items).ThenInclude(item => item.Product)
            .Where(order => order.Status == StorefrontOrderStatus.New && order.AssignedWarehouseId == null)
            .OrderBy(order => order.CreatedOnUtc).Take(200).ToArrayAsync(ct);

        var here = warehouseContext.WarehouseId;
        var productIds = orders.SelectMany(order => order.Items).Select(item => item.ProductId).Distinct().ToArray();
        var available = here is null
            ? new Dictionary<Guid, decimal>()
            : await dbContext.Inventory.AsNoTracking()
                .Where(item => item.Location.WarehouseId == here && productIds.Contains(item.ProductId))
                .GroupBy(item => item.ProductId)
                .Select(group => new { ProductId = group.Key, Quantity = group.Sum(item => item.AvailableQuantity) })
                .ToDictionaryAsync(row => row.ProductId, row => row.Quantity, ct);

        return Ok(orders.Select(order =>
        {
            var items = order.Items.OrderBy(item => item.Product.Name).Select(item => new StorefrontPoolItemResponse(
                item.Product.Name, item.Product.Sku, item.Quantity, item.UnitPrice, item.Quantity * item.UnitPrice,
                available.GetValueOrDefault(item.ProductId))).ToArray();
            return new StorefrontPoolOrderResponse(order.Id, order.Number, order.Name, order.DeliveryAddress,
                order.Notes, order.CreatedOnUtc, items.Sum(item => item.TotalPrice),
                here is not null && items.All(item => item.AvailableHere >= item.Quantity), items);
        }).ToArray());
    }

    [HttpPost("orders/{id:guid}/claim")]
    [HasPermission(PermissionCodes.ShipmentsApprove)]
    public Task<ActionResult> ClaimOrder(Guid id, CancellationToken ct) => InTransactionAsync(async () =>
    {
        await unitOfWork.LockAsync(StockLocks.Reservation, ct);
        var warehouseId = warehouseContext.WarehouseId
            ?? throw new CommandValidationException("Wybierz magazyn, który ma zrealizować zamówienie.");
        var warehouse = await dbContext.Warehouses.AsNoTracking().SingleAsync(item => item.Id == warehouseId, ct);
        var order = await orderService.OrdersWithAllocations().SingleOrDefaultAsync(item => item.Id == id, ct)
            ?? throw new ResourceNotFoundException("Nie znaleziono zamówienia.");
        if (order.AssignedWarehouseId == warehouseId && order.Status != StorefrontOrderStatus.New) return NoContent();
        if (order.AssignedWarehouseId is not null || order.Status != StorefrontOrderStatus.New)
            throw new ResourceConflictException("Zamówienie zostało już przejęte przez inny magazyn albo nie jest już dostępne.");
        foreach (var item in order.Items)
            await ReserveItemAsync(order, item, warehouse.Id, ct);

        order.AssignedWarehouseId = warehouse.Id;
        order.Status = StorefrontOrderStatus.Accepted;
        order.AcceptedOnUtc = DateTime.UtcNow;
        order.AcceptedByUserId = warehouseContext.UserId;
        await auditLogWriter.RecordAsync(new AuditLogRecord("Claim", nameof(StorefrontOrder), id.ToString(),
            $"Zamówienie przejął magazyn „{warehouse.Name}”."), ct);
        await dbContext.SaveChangesAsync(ct);
        return NoContent();
    }, ct);

    [HttpPost("orders/{id:guid}/accept")]
    [HasPermission(PermissionCodes.ShipmentsApprove)]
    public Task<ActionResult> AcceptPackingOrder(Guid id, CancellationToken ct) => InTransactionAsync(async () =>
    {
        await unitOfWork.LockAsync(StockLocks.Reservation, ct);
        var order = await PackingOrderAsync(id, ct);
        if (order.Status == StorefrontOrderStatus.Accepted) return NoContent();
        if (order.Status != StorefrontOrderStatus.New) throw new CommandValidationException("Zamówienie nie jest nowe.");
        order.Status = StorefrontOrderStatus.Accepted;
        order.AcceptedOnUtc = DateTime.UtcNow;
        order.AcceptedByUserId = warehouseContext.UserId;
        await auditLogWriter.RecordAsync(new AuditLogRecord("Accept", nameof(StorefrontOrder), id.ToString(), "Przyjęto do kompletacji."), ct);
        await dbContext.SaveChangesAsync(ct);
        return NoContent();
    }, ct);

    [HttpPost("orders/{id:guid}/pack")]
    [HasPermission(PermissionCodes.ShipmentsApprove)]
    public Task<ActionResult> PackOrder(Guid id, CancellationToken ct) => InTransactionAsync(async () =>
    {
        await unitOfWork.LockAsync(StockLocks.Reservation, ct);
        var order = await PackingOrderAsync(id, ct);
        if (order.Status is StorefrontOrderStatus.Completed or StorefrontOrderStatus.Shipped)
            return NoContent();
        if (order.Status != StorefrontOrderStatus.Accepted)
            throw new CommandValidationException("Najpierw przyjmij zamówienie do kompletacji.");

        // Sprawdzamy wszystkie pozycje przed pierwszym wydaniem towaru.
        foreach (var item in order.Items)
        {
            var allocated = item.Allocations.Sum(allocation => allocation.Quantity);
            if (allocated != item.Quantity)
                throw new ResourceConflictException("Alokacje nie pokrywają całego zamówienia.");
        }

        foreach (var allocation in order.Items.SelectMany(item => item.Allocations))
            await ConsumeAllocationAsync(order, allocation, ct);

        order.Status = StorefrontOrderStatus.Completed;
        order.CompletedOnUtc = DateTime.UtcNow;
        order.PackedByUserId = warehouseContext.UserId;
        await auditLogWriter.RecordAsync(new AuditLogRecord("Pack", nameof(StorefrontOrder), id.ToString(), "Spakowano zamówienie."), ct);
        await dbContext.SaveChangesAsync(ct);
        return NoContent();
    }, ct);

    private async Task ConsumeAllocationAsync(
        StorefrontOrder order, StorefrontOrderAllocation allocation, CancellationToken ct)
    {
        var take = allocation.Quantity - allocation.ConsumedQuantity;
        if (take <= 0) return;

        var inventory = await dbContext.Inventory.SingleAsync(item => item.Id == allocation.InventoryId, ct);
        if (inventory.ProductId != allocation.ProductId || inventory.LocationId != allocation.LocationId ||
            inventory.Quantity < take || inventory.ReservedQuantity < take)
            throw new ResourceConflictException("Stan nie pokrywa rezerwacji zamówienia.");
        var before = inventory.Quantity;
        var reserved = inventory.ReservedQuantity;
        inventory.Quantity -= take;
        inventory.ReservedQuantity -= take;
        allocation.ConsumedQuantity = allocation.Quantity;
        await publisher.Publish(new StockMovementRecordedEvent(allocation.WarehouseId, allocation.LocationId,
            allocation.ProductId, allocation.InventoryId, StockMovementType.TransferOut, before, -take, inventory.Quantity,
            reserved, -take, inventory.ReservedQuantity, "StorefrontOrder", order.Id, order.Number, "Spakowanie zamówienia."), ct);
        await publisher.Publish(new InventoryChangedEvent(inventory.ProductId, inventory.LocationId,
            inventory.Quantity, inventory.ReservedQuantity, inventory.Id, -take), ct);
    }

    [HttpPost("orders/{id:guid}/ship")]
    [HasPermission(PermissionCodes.ShipmentsApprove)]
    public Task<ActionResult> ShipOrder(Guid id, [FromBody] ShipOrderRequest request, CancellationToken ct) => InTransactionAsync(async () =>
    {
        var carrier = request.CarrierName?.Trim();
        if (string.IsNullOrEmpty(carrier) || carrier.Length > 100)
            throw new CommandValidationException("Podaj przewoźnika (do 100 znaków).");
        var trackingNumber = string.IsNullOrWhiteSpace(request.TrackingNumber) ? null : request.TrackingNumber.Trim();
        if (trackingNumber is { Length: > 100 })
            throw new CommandValidationException("Numer przesyłki może mieć najwyżej 100 znaków.");

        var order = await PackingOrderAsync(id, ct);
        if (order.Status == StorefrontOrderStatus.Shipped) return NoContent();
        if (order.Status != StorefrontOrderStatus.Completed)
            throw new CommandValidationException("Wysłać można tylko spakowane zamówienie.");
        order.Status = StorefrontOrderStatus.Shipped;
        order.ShippedOnUtc = DateTime.UtcNow;
        order.ShippedByUserId = warehouseContext.UserId;
        order.CarrierName = carrier;
        order.CarrierTrackingNumber = trackingNumber;
        await auditLogWriter.RecordAsync(new AuditLogRecord("Ship", nameof(StorefrontOrder), id.ToString(),
            $"Przekazano przewoźnikowi: {carrier}{(trackingNumber is null ? string.Empty : $", przesyłka {trackingNumber}")}."), ct);
        await dbContext.SaveChangesAsync(ct);
        return NoContent();
    }, ct);

    [HttpGet("orders/history")]
    [HasPermission(PermissionCodes.ShipmentsRead)]
    public async Task<ActionResult<IReadOnlyList<StorefrontOrderHistoryResponse>>> OrderHistory(
        [FromQuery] int? status, [FromQuery] int days = 90, CancellationToken ct = default)
    {
        if (!warehouseContext.IsAdministrator && warehouseContext.WarehouseId is null)
            throw new ForbiddenOperationException("Użytkownik nie ma przypisanego magazynu.");
        var fromUtc = DateTime.UtcNow.AddDays(-Math.Clamp(days, 1, 730));
        var query = PackingOrderQuery().Where(order => order.CreatedOnUtc >= fromUtc);
        if (status is { } value && Enum.IsDefined(typeof(StorefrontOrderStatus), value))
            query = query.Where(order => order.Status == (StorefrontOrderStatus)value);
        var orders = await query.OrderByDescending(order => order.CreatedOnUtc).Take(500).ToArrayAsync(ct);

        var userIds = orders.SelectMany(order => new[] { order.AcceptedByUserId, order.PackedByUserId, order.ShippedByUserId })
            .OfType<Guid>().Distinct().ToArray();
        var users = await dbContext.Users.AsNoTracking().Where(user => userIds.Contains(user.Id))
            .ToDictionaryAsync(user => user.Id, user => $"{user.FirstName} {user.LastName}".Trim(), ct);
        string? Name(Guid? id) => id is { } key ? users.GetValueOrDefault(key, "Usunięty użytkownik") : null;

        return Ok(orders.Select(order =>
        {
            var items = TrackingItems(order);
            return new StorefrontOrderHistoryResponse(
                order.Id, order.Number, order.Name, order.Email, order.Phone, order.DeliveryAddress,
                order.Notes, order.AssignedWarehouse?.Name ?? "Nieprzypisany", order.AssignedWarehouse?.Address,
                order.AssignedWarehouse?.TaxNumber, DisplayStatus(order.Status), order.CreatedOnUtc,
                order.AcceptedOnUtc, Name(order.AcceptedByUserId), order.CompletedOnUtc, Name(order.PackedByUserId),
                order.ShippedOnUtc, Name(order.ShippedByUserId), order.CarrierName, order.CarrierTrackingNumber,
                items.Sum(item => item.TotalPrice), items);
        }).ToArray());
    }

    [HttpPost("orders/{id:guid}/cancel")]
    [HasPermission(PermissionCodes.ShipmentsApprove)]
    public Task<ActionResult> CancelPackingOrder(Guid id, CancellationToken ct) => InTransactionAsync(async () =>
    {
        await unitOfWork.LockAsync(StockLocks.Reservation, ct);
        var order = await PackingOrderAsync(id, ct);
        if (order.Status is StorefrontOrderStatus.Completed or StorefrontOrderStatus.Shipped)
            throw new CommandValidationException("Spakowanego zamówienia nie można anulować.");
        await orderService.ReleaseAsync(order, "Anulowanie przez obsługę magazynu.", ct);
        return NoContent();
    }, ct);

    [HttpPost("tracking/{identifier}/cancel")]
    [EnableRateLimiting("checkout")]
    public Task<ActionResult> CancelOrder(string identifier, CancellationToken ct) => InTransactionAsync(async () =>
    {
        if (identifier.Length != 64 || !identifier.All(Uri.IsHexDigit))
            throw new ResourceNotFoundException("Nie znaleziono zamówienia.");
        await unitOfWork.LockAsync(StockLocks.Reservation, ct);
        var order = await orderService.OrdersWithAllocations().SingleOrDefaultAsync(item => item.TrackingToken == identifier, ct)
            ?? throw new ResourceNotFoundException("Nie znaleziono zamówienia.");
        if (order.Status == StorefrontOrderStatus.Cancelled) return NoContent();
        if (order.Status != StorefrontOrderStatus.New) throw new CommandValidationException("Zamówienie jest już obsługiwane; skontaktuj się z magazynem.");
        await orderService.ReleaseAsync(order, "Anulowanie przez klienta.", ct);
        return NoContent();
    }, ct);

    [HttpGet("orders/{identifier}/tracking")]
    [EnableRateLimiting("tracking")]
    public async Task<ActionResult<StorefrontTrackingResponse>> Tracking(string identifier, CancellationToken ct)
    {
        if (identifier.Length != 64 || !identifier.All(Uri.IsHexDigit)) return NotFound();
        var order = await dbContext.StorefrontOrders.AsNoTracking().Include(item => item.AssignedWarehouse)
            .Include(item => item.Items).ThenInclude(item => item.Product)
            .SingleOrDefaultAsync(item => item.TrackingToken == identifier, ct);
        if (order is null) return NotFound(new { message = "Nie znaleziono zamówienia." });
        var items = TrackingItems(order);
        return Ok(new StorefrontTrackingResponse(order.Id, order.Number, DisplayStatus(order.Status),
            CurrentLocation(order), TrackingDescription(order.Status), order.CreatedOnUtc, items.Sum(item => item.TotalPrice), items,
            order.CarrierName, order.CarrierTrackingNumber));
    }

    private static StorefrontTrackingItemResponse[] TrackingItems(StorefrontOrder order) =>
        order.Items.OrderBy(item => item.Product.Name)
            .Select(item => new StorefrontTrackingItemResponse(
                item.Product.Name, item.Product.Sku, item.Quantity, item.UnitPrice, item.Quantity * item.UnitPrice))
            .ToArray();

    private async Task<StorefrontOrder> PackingOrderAsync(Guid id, CancellationToken ct)
    {
        var order = await orderService.OrdersWithAllocations().SingleOrDefaultAsync(item => item.Id == id, ct)
            ?? throw new ResourceNotFoundException("Nie znaleziono zamówienia.");
        if (order.AssignedWarehouseId is not { } warehouseId || !warehouseContext.CanAccess(warehouseId))
            throw new ForbiddenOperationException("Brak dostępu do magazynu zamówienia.");
        return order;
    }

    private async Task<ActionResult<T>> InTransactionAsync<T>(Func<Task<ActionResult<T>>> action, CancellationToken ct)
    {
        ActionResult<T> result = default!;
        await unitOfWork.ExecuteInTransactionAsync(async _ => result = await action(), ct);
        return result;
    }
    private async Task<ActionResult> InTransactionAsync(Func<Task<ActionResult>> action, CancellationToken ct)
    {
        ActionResult result = default!;
        await unitOfWork.ExecuteInTransactionAsync(async _ => result = await action(), ct);
        return result;
    }

    private IQueryable<StorefrontOrder> PackingOrderQuery() => dbContext.StorefrontOrders
        .Where(order => warehouseContext.WarehouseId == null || order.AssignedWarehouseId == warehouseContext.WarehouseId)
        .AsNoTracking()
        .Include(order => order.AssignedWarehouse)
        .Include(order => order.Items)
        .ThenInclude(item => item.Product)
        .Include(order => order.Items)
        .ThenInclude(item => item.Allocations)
        .ThenInclude(allocation => allocation.Location);

    private static StorefrontPackingOrderResponse ToPackingResponse(
        StorefrontOrder order, IReadOnlyDictionary<(Guid WarehouseId, Guid ProductId), decimal> stock)
    {
        var items = new List<StorefrontPackingOrderItemResponse>();

        foreach (var item in order.Items.OrderBy(item => item.Product.Name))
        {
            var allocations = new List<StorefrontPackingAllocationResponse>();

            foreach (var allocation in item.Allocations.OrderBy(allocation => allocation.Location.LocationCode))
            {
                allocations.Add(new StorefrontPackingAllocationResponse(
                    allocation.Location.LocationCode,
                    allocation.Quantity,
                    allocation.ConsumedQuantity));
            }

            items.Add(new StorefrontPackingOrderItemResponse(
                item.Id,
                item.ProductId,
                item.Product.Name,
                item.Product.Sku,
                item.Quantity,
                item.UnitPrice,
                item.Quantity * item.UnitPrice,
                order.AssignedWarehouseId is { } warehouseId ? stock.GetValueOrDefault((warehouseId, item.ProductId)) : 0,
                allocations));
        }

        return new StorefrontPackingOrderResponse(
            order.Id,
            order.Number,
            order.Name,
            order.Email,
            order.Phone,
            order.DeliveryAddress,
            order.AssignedWarehouseId,
            order.AssignedWarehouse?.Name ?? "Nieprzypisany",
            DisplayStatus(order.Status),
            CurrentLocation(order),
            order.CreatedOnUtc,
            order.AcceptedOnUtc,
            order.CompletedOnUtc,
            items.Sum(item => item.TotalPrice),
            items);
    }

    private async Task<WarehouseSelection?> SelectWarehouseAsync(
        IReadOnlyCollection<StorefrontOrderItemRequest> requestedItems,
        CancellationToken cancellationToken)
    {
        var requestedProductIds = requestedItems.Select(item => item.ProductId).ToArray();

        var inventories = await dbContext.Inventory
            .AsNoTracking()
            .Include(inventory => inventory.Location)
            .ThenInclude(location => location.Warehouse)
            .Where(inventory => requestedProductIds.Contains(inventory.ProductId))
            .ToArrayAsync(cancellationToken);

        WarehouseSelection? bestWarehouse = null;

        foreach (var warehouseGroup in inventories.GroupBy(inventory => inventory.Location.WarehouseId))
        {
            var availableByProduct = new Dictionary<Guid, decimal>();

            foreach (var inventory in warehouseGroup)
            {
                var productId = inventory.ProductId;
                availableByProduct[productId] = availableByProduct.GetValueOrDefault(productId) + inventory.AvailableQuantity;
            }

            // Całe zamówienie musi obsłużyć jeden magazyn.
            var surplus = CalculateSurplus(requestedItems, availableByProduct);
            if (surplus is null)
                continue;

            var warehouse = warehouseGroup.First().Location.Warehouse;
            var candidate = new WarehouseSelection(warehouse.Id, warehouse.Name, surplus.Value);
            if (bestWarehouse is null || candidate.IsPreferredTo(bestWarehouse))
                bestWarehouse = candidate;
        }

        return bestWarehouse;
    }

    private static decimal? CalculateSurplus(
        IReadOnlyCollection<StorefrontOrderItemRequest> items,
        IReadOnlyDictionary<Guid, decimal> availableByProduct)
    {
        var surplus = 0m;
        foreach (var item in items)
        {
            var available = availableByProduct.GetValueOrDefault(item.ProductId);
            if (available < item.Quantity)
                return null;

            surplus += available - item.Quantity;
        }

        return surplus;
    }

    private async Task ReserveItemAsync(
        StorefrontOrder order,
        StorefrontOrderItem item,
        Guid warehouseId,
        CancellationToken cancellationToken)
    {
        var inventories = await dbContext.Inventory
            .FromSqlInterpolated($"SELECT * FROM [Inventory] WITH (UPDLOCK, ROWLOCK) WHERE [ProductId] = {item.ProductId}")
            .Include(inventory => inventory.Location)
            .Where(inventory =>
                inventory.ProductId == item.ProductId &&
                inventory.Location.WarehouseId == warehouseId)
            .OrderBy(inventory => inventory.Location.LocationCode)
            .ToArrayAsync(cancellationToken);

        var remaining = item.Quantity;
        foreach (var inventory in inventories)
        {
            if (remaining <= 0) break;

            var take = Math.Min(inventory.FreeQuantity, remaining);
            if (take <= 0) continue;

            var reservedBefore = inventory.ReservedQuantity;
            inventory.ReservedQuantity += take;
            var allocation = new StorefrontOrderAllocation
            {
                Id = Guid.NewGuid(),
                StorefrontOrderItemId = item.Id,
                WarehouseId = warehouseId,
                LocationId = inventory.LocationId,
                InventoryId = inventory.Id,
                ProductId = item.ProductId,
                Quantity = take,
                ConsumedQuantity = 0
            };
            item.Allocations.Add(allocation);
            dbContext.Entry(allocation).State = EntityState.Added;

            await publisher.Publish(new StockMovementRecordedEvent(warehouseId,
                inventory.LocationId, inventory.ProductId, inventory.Id, StockMovementType.Reservation,
                inventory.Quantity, 0, inventory.Quantity, reservedBefore, take, inventory.ReservedQuantity,
                "StorefrontOrder", order.Id, order.Number, "Rezerwacja zamówienia ze sklepu."), cancellationToken);
            await publisher.Publish(new InventoryChangedEvent(inventory.ProductId, inventory.LocationId,
                inventory.Quantity, inventory.ReservedQuantity, inventory.Id, 0), cancellationToken);
            remaining -= take;
        }

        if (remaining > 0)
            throw new CommandValidationException("Magazyn nie ma wystarczającego stanu dla całego zamówienia.");
    }

    private static string DisplayStatus(StorefrontOrderStatus status) => status switch
    {
        StorefrontOrderStatus.New => "Nowe",
        StorefrontOrderStatus.Accepted => "Przyjęte do realizacji",
        StorefrontOrderStatus.Completed => "Spakowane",
        StorefrontOrderStatus.Shipped => "Wysłane",
        StorefrontOrderStatus.Cancelled => "Anulowane",
        _ => status.ToString()
    };

    private static string CurrentLocation(StorefrontOrder order) => order.Status switch
    {
        StorefrontOrderStatus.New => FormatLocation("Biuro obsługi zamówień", order.AssignedWarehouse?.Name),
        StorefrontOrderStatus.Accepted => FormatLocation("Magazyn kompletacji", order.AssignedWarehouse?.Name),
        StorefrontOrderStatus.Completed => FormatLocation("Strefa wysyłek", order.AssignedWarehouse?.Name),
        StorefrontOrderStatus.Shipped => string.IsNullOrWhiteSpace(order.CarrierName) ? "Przekazane przewoźnikowi" : $"Przekazane przewoźnikowi: {order.CarrierName}",
        StorefrontOrderStatus.Cancelled => "Zamówienie zamknięte",
        _ => "System Magazine"
    };

    private static string TrackingDescription(StorefrontOrderStatus status) => status switch
    {
        StorefrontOrderStatus.New => "Zamówienie zostało zapisane i czeka na przyjęcie przez jeden z magazynów.",
        StorefrontOrderStatus.Accepted => "Zamówienie jest kompletowane w magazynie.",
        StorefrontOrderStatus.Completed => "Zamówienie zostało spakowane i czeka na przekazanie kurierowi.",
        StorefrontOrderStatus.Shipped => "Zamówienie zostało przekazane przewoźnikowi.",
        StorefrontOrderStatus.Cancelled => "Zamówienie zostało anulowane.",
        _ => "Status zamówienia został zarejestrowany w systemie."
    };

    private static string FormatLocation(string location, string? warehouseName) =>
        string.IsNullOrWhiteSpace(warehouseName)
            ? location
            : $"{location} - {warehouseName}";

    private record WarehouseSelection(Guid WarehouseId, string WarehouseName, decimal Surplus)
    {
        public bool IsPreferredTo(WarehouseSelection other) =>
            Surplus < other.Surplus ||
            (Surplus == other.Surplus && string.CompareOrdinal(WarehouseName, other.WarehouseName) < 0);
    }
}
