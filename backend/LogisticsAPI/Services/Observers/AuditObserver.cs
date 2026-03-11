using LogisticsAPI.Models;
using MongoDB.Driver;

namespace LogisticsAPI.Services.Observers;

// Observer Pattern - Audit Observer logs all events to the database
public class AuditObserver : IEventObserver
{
    private readonly IMongoCollection<AuditLog> _auditLogs;

    public AuditObserver(IMongoDatabase database)
    {
        _auditLogs = database.GetCollection<AuditLog>("auditLogs");
    }

    public async Task OnEventAsync(SystemEvent systemEvent)
    {
        var auditLog = new AuditLog
        {
            Action = systemEvent.Type.ToString(),
            EntityType = systemEvent.EntityType,
            EntityId = systemEvent.EntityId,
            PerformedBy = systemEvent.PerformedBy,
            PerformedByName = systemEvent.PerformedByName,
            Details = systemEvent.Details,
            Timestamp = systemEvent.Timestamp
        };

        await _auditLogs.InsertOneAsync(auditLog);
    }
}
