namespace MagazineAPIDomain.Repositories;

public interface IUnitOfWork
{
    Task ExecuteInTransactionAsync(
        Func<CancellationToken, Task> operation,
        CancellationToken cancellationToken = default);

    Task LockAsync(string resource, CancellationToken cancellationToken = default);
}

public static class StockLocks
{
    public const string Reservation = "stock-reservation";
}
