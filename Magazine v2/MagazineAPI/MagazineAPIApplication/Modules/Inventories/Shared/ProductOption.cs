namespace MagazineAPIApplication.Modules.Inventories;

public record ProductOption(Guid Id, string Name, string Sku, string? UnitSymbol, bool UnitAllowsFraction);
