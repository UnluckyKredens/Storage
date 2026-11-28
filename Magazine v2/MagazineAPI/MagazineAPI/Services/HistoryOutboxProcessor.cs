using System.Text.Json;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Entities.History;
using MagazineAPInfrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MagazineAPI.Services;

public sealed class HistoryOutboxProcessor(IServiceScopeFactory scopes, ILogger<HistoryOutboxProcessor> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try { await ProcessBatchAsync(stoppingToken); }
            catch (Exception ex) when (ex is not OperationCanceledException)
            { logger.LogWarning(ex, "Historia jest chwilowo niedostępna; wiadomości pozostają w outboxie."); }
            await Task.Delay(TimeSpan.FromSeconds(2), stoppingToken);
        }
    }

    public async Task<int> ProcessBatchAsync(CancellationToken cancellationToken = default)
    {
        await using var scope = scopes.CreateAsyncScope();
        var source = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var history = scope.ServiceProvider.GetRequiredService<HistoryDbContext>();
        var messages = await source.HistoryOutboxMessages.Where(message => message.ProcessedOnUtc == null)
            .OrderBy(message => message.CreatedOnUtc).Take(100).ToArrayAsync(cancellationToken);
        foreach (var message in messages)
        {
            try
            {
                if (message.EntityType == nameof(InventoryHistory))
                {
                    var entry = JsonSerializer.Deserialize<InventoryHistory>(message.Payload)
                        ?? throw new JsonException("Pusty ładunek historii.");
                    if (entry.Id == Guid.Empty) throw new JsonException("Pusty identyfikator historii.");
                    if (!await history.InventoryHistories.AnyAsync(item => item.Id == message.Id, cancellationToken))
                        history.InventoryHistories.Add(entry);
                }
                else if (message.EntityType == nameof(ShipmentHistory))
                {
                    var entry = JsonSerializer.Deserialize<ShipmentHistory>(message.Payload)
                        ?? throw new JsonException("Pusty ładunek historii.");
                    if (entry.Id == Guid.Empty) throw new JsonException("Pusty identyfikator historii.");
                    if (!await history.ShipmentHistories.AnyAsync(item => item.Id == message.Id, cancellationToken))
                        history.ShipmentHistories.Add(entry);
                }
                else throw new JsonException($"Nieobsługiwany typ outboxa: {message.EntityType}.");
            }
            catch (JsonException ex)
            {
                // Wiadomość nieodwracalnie uszkodzona nie może blokować całej kolejki historii.
                logger.LogError(ex, "Pominięto uszkodzoną wiadomość outboxa {MessageId}.", message.Id);
            }
            try
            {
                await history.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException ex) when (IsPermanentConstraintError(ex))
            {
                // Błąd ograniczeń bazy historii dla jednej wiadomości (po wyczerpaniu ponowień) nie może blokować kolejki.
                logger.LogError(ex, "Pominięto wiadomość outboxa {MessageId}, której nie da się zapisać w historii.", message.Id);
            }
            message.ProcessedOnUtc = DateTime.UtcNow;
            await source.SaveChangesAsync(cancellationToken);
            history.ChangeTracker.Clear();
        }
        return messages.Length;
    }

    // Tylko trwałe błędy danych (klucz, ograniczenie, obcięcie) kwalifikują wiadomość do pominięcia.
    // Błędy środowiskowe (brak miejsca, utrata połączenia) zostawiają ją w kolejce do ponowienia.
    private static bool IsPermanentConstraintError(DbUpdateException exception) =>
        exception.InnerException is Microsoft.Data.SqlClient.SqlException { Number: 2601 or 2627 or 547 or 515 or 8152 };
}
