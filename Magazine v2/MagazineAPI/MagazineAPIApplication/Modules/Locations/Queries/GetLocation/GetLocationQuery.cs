using Mediator;

namespace MagazineAPIApplication.Modules.Locations;

public record GetLocationQuery(Guid Id) : IQuery<LocationView>;
