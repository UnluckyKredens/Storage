using Mediator;

namespace MagazineAPIApplication.Modules.UnitsOfMeasure;

public record SaveUnitOfMeasureCommand(
    Guid? Id,
    string Name,
    string Symbol) : ICommand<UnitOfMeasureView>;
