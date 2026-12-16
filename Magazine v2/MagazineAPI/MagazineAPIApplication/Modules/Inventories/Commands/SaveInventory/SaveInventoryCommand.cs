using Mediator;

namespace MagazineAPIApplication.Modules.Inventories;

public record SaveInventoryCommand(
    Guid? Id, Guid ProductId, Guid LocationId, decimal Quantity, decimal ReservedQuantity) : ICommand<Guid>;
