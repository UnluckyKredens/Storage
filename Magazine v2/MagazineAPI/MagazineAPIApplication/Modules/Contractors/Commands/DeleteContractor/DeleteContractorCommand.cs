using Mediator;

namespace MagazineAPIApplication.Modules.Contractors;

public record DeleteContractorCommand(Guid Id) : ICommand<bool>;
