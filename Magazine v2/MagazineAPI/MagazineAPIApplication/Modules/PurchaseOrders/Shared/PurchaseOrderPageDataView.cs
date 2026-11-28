using MagazineAPIApplication.Modules.Warehouses;

namespace MagazineAPIApplication.Modules.PurchaseOrders;

public record PurchaseOrderPageDataView(
    WarehouseView Warehouse,
    IReadOnlyList<PurchaseOrderContractorView> Suppliers,
    IReadOnlyList<PurchaseOrderProductView> Products,
    string? HubWarehouseName = null);

public record PurchaseOrderContractorView(Guid Id, string Name, string TaxNumber);

public record PurchaseOrderProductView(
    Guid ProductId,
    string Name,
    string Sku,
    string Barcode,
    decimal PurchasePrice,
    string? UnitSymbol = null,
    bool UnitAllowsFraction = false);
