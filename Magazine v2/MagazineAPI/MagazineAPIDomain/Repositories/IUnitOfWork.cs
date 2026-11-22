namespace MagazineAPIDomain.Repositories;

public interface IUnitOfWork
{
    Task ExecuteInTransactionAsync(
        Func<CancellationToken, Task> operation,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Zakłada wyłączną blokadę aplikacyjną ważną do końca bieżącej transakcji (musi być otwarta).
    /// Serializuje operacje rezerwujące ten sam towar, co zapobiega zakleszczeniom przy izolacji Serializable.
    /// Konwencja: każdy handler lub akcja zmieniająca stany magazynowe lub rezerwacje wywołuje to jako pierwszą instrukcję
    /// (przed odczytami), z <see cref="StockLocks.Reservation"/>. Walidację składniową żądania rób przed blokadą.
    /// </summary>
    Task LockAsync(string resource, CancellationToken cancellationToken = default);
}

public static class StockLocks
{
    /// <summary>Wspólna blokada dla wszystkich operacji rezerwujących lub zwalniających rezerwacje towaru.</summary>
    public const string Reservation = "stock-reservation";
}
