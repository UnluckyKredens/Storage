using Mediator;

namespace MagazineAPIApplication.Modules.UnitsOfMeasure;

public record GetUnitsOfMeasureQuery() : IQuery<IReadOnlyList<UnitOfMeasureView>>;
