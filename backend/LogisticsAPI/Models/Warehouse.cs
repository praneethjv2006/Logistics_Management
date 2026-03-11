using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace LogisticsAPI.Models;

public class Warehouse
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = null!;

    [BsonElement("name")]
    public string Name { get; set; } = null!;

    [BsonElement("city")]
    public string City { get; set; } = null!;

    [BsonElement("address")]
    public string Address { get; set; } = null!;

    [BsonElement("capacity")]
    public int Capacity { get; set; }

    [BsonElement("currentOccupancy")]
    public int CurrentOccupancy { get; set; }

    [BsonElement("managerId")]
    public string? ManagerId { get; set; }

    [BsonElement("isActive")]
    public bool IsActive { get; set; } = true;

    [BsonElement("createdAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
