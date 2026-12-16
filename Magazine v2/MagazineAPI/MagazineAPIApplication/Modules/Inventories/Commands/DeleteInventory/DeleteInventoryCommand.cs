using Mediator;

namespace MagazineAPIApplication.Modules.Inventories;

public record DeleteInventoryCommand(Guid Id) : ICommand<bool>;
