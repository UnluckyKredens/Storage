using Mediator;

namespace MagazineAPIApplication.Modules.PurchaseOrders;

public record GetPurchaseOrdersQuery : IQuery<IReadOnlyList<PurchaseOrderView>>;
