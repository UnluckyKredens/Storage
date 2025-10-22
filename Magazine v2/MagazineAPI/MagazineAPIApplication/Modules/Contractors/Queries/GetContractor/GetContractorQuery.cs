using Mediator;

namespace MagazineAPIApplication.Modules.Contractors;

public record GetContractorQuery(Guid Id) : IQuery<ContractorView>;
