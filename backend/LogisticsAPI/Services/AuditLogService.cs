using LogisticsAPI.Models;
using MongoDB.Driver;

namespace LogisticsAPI.Services;

public class AuditLogService
{
    private readonly IMongoCollection<AuditLog> _auditLogs;

    public AuditLogService(IMongoDatabase database)
    {
        _auditLogs = database.GetCollection<AuditLog>("auditLogs");
    }

    public async Task<List<AuditLog>> GetLogsAsync(
        string? entityType = null,
        string? entityId = null,
        string? performedBy = null,
        DateTime? from = null,
        DateTime? to = null,
        int limit = 100)
    {
        var filterBuilder = Builders<AuditLog>.Filter;
        var filters = new List<FilterDefinition<AuditLog>>();

        if (entityType != null) filters.Add(filterBuilder.Eq(a => a.EntityType, entityType));
        if (entityId != null) filters.Add(filterBuilder.Eq(a => a.EntityId, entityId));
        if (performedBy != null) filters.Add(filterBuilder.Eq(a => a.PerformedBy, performedBy));
        if (from.HasValue) filters.Add(filterBuilder.Gte(a => a.Timestamp, from.Value));
        if (to.HasValue) filters.Add(filterBuilder.Lte(a => a.Timestamp, to.Value));

        var filter = filters.Count > 0 ? filterBuilder.And(filters) : filterBuilder.Empty;

        return await _auditLogs.Find(filter)
            .SortByDescending(a => a.Timestamp)
            .Limit(limit)
            .ToListAsync();
    }

    public async Task<long> GetCountAsync(DateTime? from = null, DateTime? to = null)
    {
        var filterBuilder = Builders<AuditLog>.Filter;
        var filters = new List<FilterDefinition<AuditLog>>();

        if (from.HasValue) filters.Add(filterBuilder.Gte(a => a.Timestamp, from.Value));
        if (to.HasValue) filters.Add(filterBuilder.Lte(a => a.Timestamp, to.Value));

        var filter = filters.Count > 0 ? filterBuilder.And(filters) : filterBuilder.Empty;
        return await _auditLogs.CountDocumentsAsync(filter);
    }
}
