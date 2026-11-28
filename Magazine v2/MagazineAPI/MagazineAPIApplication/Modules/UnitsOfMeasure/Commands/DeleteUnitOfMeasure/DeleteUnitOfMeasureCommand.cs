using Mediator;

namespace MagazineAPIApplication.Modules.UnitsOfMeasure;

public record DeleteUnitOfMeasureCommand(Guid Id) : ICommand<bool>;
