namespace MagazineAPIApplication.Modules.Categories;

public record CategoryView(
    Guid Id,
    string Name,
    string? Description);
