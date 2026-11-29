using Mediator;

namespace MagazineAPIApplication.Modules.Categories;

public record DeleteCategoryCommand(Guid Id) : ICommand<bool>;
