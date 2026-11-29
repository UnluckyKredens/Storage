namespace MagazineAPIApplication.Modules.UnitsOfMeasure;

public record UnitOfMeasureView(
    Guid Id,
    string Name,
    string Symbol,
    bool AllowsFraction);
