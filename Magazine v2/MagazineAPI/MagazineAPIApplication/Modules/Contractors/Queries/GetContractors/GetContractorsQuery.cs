using Mediator;

namespace MagazineAPIApplication.Modules.Contractors;

public record GetContractorsQuery() : IQuery<IReadOnlyList<ContractorView>>;
