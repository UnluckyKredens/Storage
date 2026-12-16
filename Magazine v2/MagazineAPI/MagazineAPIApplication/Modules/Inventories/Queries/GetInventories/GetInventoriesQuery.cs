using Mediator;

namespace MagazineAPIApplication.Modules.Inventories;

public record GetInventoriesQuery() : IQuery<IReadOnlyList<InventoryView>>;
