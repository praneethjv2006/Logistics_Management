using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace LogisticsAPI.Models;

public class AuditLog
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = null!;

    [BsonElement("action")]
    public string Action { get; set; } = null!;

    [BsonElement("entityType")]
    public string EntityType { get; set; } = null!; // User, Warehouse, Inventory, Shipment

    [BsonElement("entityId")]
    public string EntityId { get; set; } = null!;

    [BsonElement("performedBy")]
    public string PerformedBy { get; set; } = null!;

    [BsonElement("performedByName")]
    public string PerformedByName { get; set; } = null!;

    [BsonElement("details")]
    public string? Details { get; set; }

    [BsonElement("oldValues")]
    public string? OldValues { get; set; }

    [BsonElement("newValues")]
    public string? NewValues { get; set; }

    [BsonElement("timestamp")]
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
