using Mediator;

namespace MagazineAPIApplication.Modules.Categories;

public record GetCategoriesQuery() : IQuery<IReadOnlyList<CategoryView>>;
