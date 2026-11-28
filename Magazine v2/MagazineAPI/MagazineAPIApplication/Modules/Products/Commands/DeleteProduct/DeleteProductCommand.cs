using Mediator;

namespace MagazineAPIApplication.Modules.Products;

public record DeleteProductCommand(Guid Id) : ICommand<bool>;
