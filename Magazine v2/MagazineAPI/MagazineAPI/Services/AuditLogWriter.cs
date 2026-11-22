using MagazineAPIApplication.Common.Interfaces;
using MagazineAPIDomain.Entities;
using MagazineAPIDomain.Repositories;
using MagazineAPIApplication.Common.Security;

namespace MagazineAPI.Services;

public sealed class AuditLogWriter(
    IRepository<AuditLog> auditLogRepository,
    IWarehouseContext currentUser) : IAuditLogWriter
{
    public async Task RecordAsync(AuditLogRecord record, CancellationToken cancellationToken = default)
    {
        var auditLog = new AuditLog
        {
            Id = Guid.NewGuid(),
            CreatedOnUtc = DateTime.UtcNow,
            UserId = record.UserId ?? currentUser.UserId,
            Action = record.Action,
            EntityName = record.EntityName,
            EntityId = record.EntityId,
            Summary = record.Summary,
            BeforeValuesJson = record.BeforeValuesJson,
            AfterValuesJson = record.AfterValuesJson
        };

        await auditLogRepository.AddAsync(auditLog, cancellationToken);
    }
}
