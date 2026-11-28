using Mediator;

namespace MagazineAPIApplication.Modules.Categories;

public record GetCategoryQuery(Guid Id) : IQuery<CategoryView>;
