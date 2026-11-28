using Mediator;

namespace MagazineAPIApplication.Modules.UnitsOfMeasure;

public record SaveUnitOfMeasureCommand(
    Guid? Id,
    string Name,
    string Symbol,
    bool AllowsFraction) : ICommand<UnitOfMeasureView>;
