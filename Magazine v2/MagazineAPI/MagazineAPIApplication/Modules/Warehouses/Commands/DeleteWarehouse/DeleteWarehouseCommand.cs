using Mediator;

namespace MagazineAPIApplication.Modules.Warehouses;

public record DeleteWarehouseCommand(Guid Id) : ICommand<bool>;
