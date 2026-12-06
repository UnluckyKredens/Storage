using Mediator;

namespace MagazineAPIApplication.Modules.PurchaseOrders;

public record ApprovePurchaseOrderCommand(
    Guid PurchaseOrderId,
    string InvoiceNumber,
    string PaperDocumentNumber,
    string? Notes) : ICommand<bool>;
