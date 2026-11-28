using Mediator;

namespace MagazineAPIApplication.Modules.WarehouseOperations;

public record GetWarehouseOperationsQuery : IQuery<IReadOnlyList<WarehouseOperationView>>;
