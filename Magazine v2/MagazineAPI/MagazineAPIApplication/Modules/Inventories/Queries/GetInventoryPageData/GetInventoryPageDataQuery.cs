using Mediator;

namespace MagazineAPIApplication.Modules.Inventories;

public record GetInventoryPageDataQuery() : IQuery<InventoryPageDataView>;
