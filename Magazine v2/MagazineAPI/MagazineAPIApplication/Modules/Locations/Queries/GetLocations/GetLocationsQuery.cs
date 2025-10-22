using Mediator;

namespace MagazineAPIApplication.Modules.Locations;

public record GetLocationsQuery() : IQuery<IReadOnlyList<LocationView>>;
