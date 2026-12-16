using Mediator;

namespace MagazineAPIApplication.Modules.Locations;

public record DeleteLocationCommand(Guid Id) : ICommand<bool>;
