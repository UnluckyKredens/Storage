using Mediator;

namespace MagazineAPIApplication.Modules.PurchaseOrders;

public record CreatePurchaseOrderCommand(
    Guid ContractorId,
    IReadOnlyList<CreatePurchaseOrderItem> Items,
    string? Notes) : ICommand<Guid>;

public record CreatePurchaseOrderItem(Guid ProductId, decimal Quantity, decimal? UnitPrice);
