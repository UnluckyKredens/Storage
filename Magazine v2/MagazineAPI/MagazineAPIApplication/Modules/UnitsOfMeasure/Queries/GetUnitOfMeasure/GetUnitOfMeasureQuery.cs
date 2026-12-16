using Mediator;

namespace MagazineAPIApplication.Modules.UnitsOfMeasure;

public record GetUnitOfMeasureQuery(Guid Id) : IQuery<UnitOfMeasureView>;
