using System.Data;
using MagazineAPIDomain.Repositories;
using Microsoft.EntityFrameworkCore;

namespace MagazineAPInfrastructure.Persistence;

public class UnitOfWork(AppDbContext dbContext) : IUnitOfWork
{
    public async Task LockAsync(string resource, CancellationToken cancellationToken = default)
    {
        if (dbContext.Database.CurrentTransaction is null)
            throw new InvalidOperationException("Blokada aplikacyjna wymaga otwartej transakcji.");

        await dbContext.Database.ExecuteSqlInterpolatedAsync(
            $@"DECLARE @result int;
               EXEC @result = sp_getapplock @Resource = {resource}, @LockMode = N'Exclusive',
                    @LockOwner = N'Transaction', @LockTimeout = 10000;
               IF @result < 0 THROW 51001, 'Nie udało się uzyskać blokady operacji magazynowej. Spróbuj ponownie.', 1;",
            cancellationToken);
    }

    public async Task ExecuteInTransactionAsync(
        Func<CancellationToken, Task> operation,
        CancellationToken cancellationToken = default)
    {
        if (dbContext.Database.CurrentTransaction is not null)
        {
            await operation(cancellationToken);
            return;
        }
        var executionStrategy = dbContext.Database.CreateExecutionStrategy();
        await executionStrategy.ExecuteAsync(async () =>
        {
            dbContext.ChangeTracker.Clear();
            await using var transaction = await dbContext.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                cancellationToken);
            await operation(cancellationToken);
            await dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        });
    }
}
