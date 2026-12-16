using Mediator;

namespace MagazineAPIApplication.Modules.Inventories;

public record GetInventoryQuery(Guid Id) : IQuery<InventoryView>;
