using Mediator;

namespace MagazineAPIApplication.Modules.PurchaseOrders;

public record GetPurchaseOrderQuery(Guid PurchaseOrderId) : IQuery<PurchaseOrderView>;
