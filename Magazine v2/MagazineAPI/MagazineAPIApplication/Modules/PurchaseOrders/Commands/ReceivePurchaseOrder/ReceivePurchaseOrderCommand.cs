using Mediator;

namespace MagazineAPIApplication.Modules.PurchaseOrders;

public record ReceivePurchaseOrderCommand(
    Guid PurchaseOrderId,
    IReadOnlyCollection<Guid> CheckedItemIds,
    string? Notes) : ICommand<bool>;
