using System.Data;
using System.Globalization;
using System.Text;
using MagazineAPIApplication.Common.Interfaces;
using MagazineAPIDomain.Entities;
using MagazineAPInfrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MagazineAPI.Services;

public class DocumentNumberGenerator(AppDbContext dbContext, MagazineAPIDomain.Repositories.IUnitOfWork unitOfWork) : IDocumentNumberGenerator
{
    public async Task<string> GenerateAsync(
        Guid warehouseId,
        string documentType,
        DateTime utcNow,
        CancellationToken cancellationToken = default)
    {
        if (warehouseId == Guid.Empty)
            throw new InvalidOperationException("Magazyn jest wymagany do numeracji dokumentu.");
        if (string.IsNullOrWhiteSpace(documentType))
            throw new InvalidOperationException("Typ dokumentu jest wymagany do numeracji.");

        var normalizedType = NormalizeDocumentType(documentType);
        var year = utcNow.Year;
        string number = string.Empty;
        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var warehouse = await dbContext.Warehouses
                .AsNoTracking()
                .SingleOrDefaultAsync(item => item.Id == warehouseId, ct)
                ?? throw new InvalidOperationException("Magazyn do numeracji dokumentu nie istnieje.");

            var sequence = await dbContext.DocumentNumberSequences
                .FromSqlInterpolated($"SELECT * FROM [DocumentNumberSequences] WITH (UPDLOCK, ROWLOCK) WHERE [WarehouseId] = {warehouseId} AND [DocumentType] = {normalizedType} AND [Year] = {year}")
                .SingleOrDefaultAsync(ct);

            if (sequence is null)
            {
                sequence = new DocumentNumberSequence
                {
                    Id = Guid.NewGuid(),
                    WarehouseId = warehouseId,
                    DocumentType = normalizedType,
                    Year = year,
                    LastNumber = 0,
                    UpdatedOnUtc = utcNow
                };
                await dbContext.DocumentNumberSequences.AddAsync(sequence, ct);
            }

            sequence.LastNumber += 1;
            sequence.UpdatedOnUtc = utcNow;

            await dbContext.SaveChangesAsync(ct);
            var otherWarehouses = await dbContext.Warehouses
                .AsNoTracking()
                .Where(item => item.Id != warehouseId)
                .ToListAsync(ct);
            number = $"{WarehousePrefix(warehouse, otherWarehouses)}/{normalizedType}/{year}/{sequence.LastNumber:000000}";
        }, cancellationToken);
        return number;
    }

    private static string WarehousePrefix(Warehouse warehouse, IReadOnlyCollection<Warehouse> others)
    {
        var prefix = Slug(warehouse.Name);
        if (prefix.Length == 0)
            prefix = "MAG";

        var prefixIsShared = others.Any(other => Slug(other.Name) == prefix);
        if (!prefixIsShared)
            return prefix;

        var idStart = warehouse.Id.ToString("N").Substring(0, 4).ToUpperInvariant();
        return $"{prefix}-{idStart}";
    }

    private static string Slug(string name)
    {
        var head = name.Split(new[] { " – ", " - ", " — " }, StringSplitOptions.None)[0];
        var result = new StringBuilder();
        foreach (var character in head.Normalize(NormalizationForm.FormD))
        {
            if (result.Length == 16)
                break;
            if (CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark)
                continue;

            var letter = character;
            if (letter == 'ł') letter = 'l';
            if (letter == 'Ł') letter = 'L';

            if (char.IsLetterOrDigit(letter))
                result.Append(letter);
        }

        return result.ToString().ToUpperInvariant();
    }

    private static string NormalizeDocumentType(string value)
    {
        var normalized = new string(value
            .Trim()
            .ToUpperInvariant()
            .Where(char.IsLetterOrDigit)
            .Take(20)
            .ToArray());

        if (normalized.Length == 0)
            throw new InvalidOperationException("Typ dokumentu nie zawiera znaków do numeracji.");

        return normalized;
    }
}
