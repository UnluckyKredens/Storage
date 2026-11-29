using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Repositories;
using Mediator;

namespace MagazineAPIApplication.Modules.UnitsOfMeasure;

public class SaveUnitOfMeasureCommandHandler(IRepository<UnitOfMeasure> repository, IRepository<Product> productRepository)
    : ICommandHandler<SaveUnitOfMeasureCommand, UnitOfMeasureView>
{
    public async ValueTask<UnitOfMeasureView> Handle(SaveUnitOfMeasureCommand command, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(command.Name)) throw new CommandValidationException("Pole Name jest wymagane.");
        if (string.IsNullOrWhiteSpace(command.Symbol)) throw new CommandValidationException("Pole Symbol jest wymagane.");

        var name = command.Name.Trim();
        var symbol = command.Symbol.Trim();
        var duplicates = await repository.FilterByAsync(
            x => x.Id != command.Id && (x.Name.ToLower() == name.ToLower() || x.Symbol.ToLower() == symbol.ToLower()),
            cancellationToken);
        if (duplicates.Count > 0)
            throw new ResourceConflictException("Jednostka o takiej nazwie lub symbolu już istnieje.");

        if (command.Id is null)
        {
            var item = new UnitOfMeasure
            {
                Id = Guid.NewGuid(),
                Name = command.Name.Trim(),
                Symbol = command.Symbol.Trim(),
                AllowsFraction = command.AllowsFraction
            };
            await repository.AddAsync(item, cancellationToken);
            return UnitOfMeasureMapper.ToView(item);
        }

        var existing = await repository.FirstOrDefaultAsync(x => x.Id == command.Id, cancellationToken);
        if (existing is null) throw new ResourceNotFoundException("Rekord nie został znaleziony.");
        if (existing.AllowsFraction != command.AllowsFraction &&
            (await productRepository.FilterByAsync(x => x.UnitOfMeasureId == existing.Id, cancellationToken)).Count > 0)
            throw new ResourceConflictException(
                "Nie można zmienić obsługi ułamków, gdy jednostka jest używana przez produkty.");
        existing.Name = command.Name.Trim();
        existing.Symbol = command.Symbol.Trim();
        existing.AllowsFraction = command.AllowsFraction;
        await repository.UpdateAsync(existing, cancellationToken);
        return UnitOfMeasureMapper.ToView(existing);
    }
}
