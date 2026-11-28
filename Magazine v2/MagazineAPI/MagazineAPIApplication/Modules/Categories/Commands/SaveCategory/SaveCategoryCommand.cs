using Mediator;

namespace MagazineAPIApplication.Modules.Categories;

public record SaveCategoryCommand(
    Guid? Id,
    string Name,
    string? Description) : ICommand<CategoryView>;
