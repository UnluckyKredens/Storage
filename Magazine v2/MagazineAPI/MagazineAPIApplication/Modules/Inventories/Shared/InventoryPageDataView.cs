namespace MagazineAPIApplication.Modules.Inventories;

public record InventoryPageDataView(
    IReadOnlyList<ProductOption> Products, IReadOnlyList<LocationOption> Locations);
