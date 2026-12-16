using System.Text.Json;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Entities.History;
using MagazineAPInfrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MagazineAPI.Services;

public class HistoryOutboxProcessor(IServiceScopeFactory scopes, ILogger<HistoryOutboxProcessor> logger)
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
                logger.LogError(ex, "Pominięto uszkodzoną wiadomość outboxa {MessageId}.", message.Id);
            }
            try
            {
                await history.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException ex) when (IsPermanentConstraintError(ex))
            {
                logger.LogError(ex, "Pominięto wiadomość outboxa {MessageId}, której nie da się zapisać w historii.", message.Id);
            }
            message.ProcessedOnUtc = DateTime.UtcNow;
            await source.SaveChangesAsync(cancellationToken);
            history.ChangeTracker.Clear();
        }
        return messages.Length;
    }

    private const int DuplicateIndexKey = 2601;
    private const int DuplicatePrimaryKey = 2627;
    private const int ConstraintConflict = 547;
    private const int NullNotAllowed = 515;
    private const int TextTooLong = 8152;
    private const int TextTooLongWithColumnName = 2628;

    private static bool IsPermanentConstraintError(DbUpdateException exception)
    {
        if (exception.InnerException is OverflowException)
            return true;
        if (exception.InnerException is not Microsoft.Data.SqlClient.SqlException sqlException)
            return false;

        return sqlException.Number is DuplicateIndexKey or DuplicatePrimaryKey or ConstraintConflict or NullNotAllowed
            or TextTooLong or TextTooLongWithColumnName;
    }
}
