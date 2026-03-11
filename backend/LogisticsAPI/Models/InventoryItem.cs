using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace LogisticsAPI.Models;

public class InventoryItem
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = null!;

    [BsonElement("sku")]
    public string SKU { get; set; } = null!;

    [BsonElement("name")]
    public string Name { get; set; } = null!;

    [BsonElement("description")]
    public string? Description { get; set; }

    [BsonElement("category")]
    public string Category { get; set; } = null!;

    [BsonElement("warehouseId")]
    public string WarehouseId { get; set; } = null!;

    [BsonElement("quantity")]
    public int Quantity { get; set; }

    [BsonElement("minStockLevel")]
    public int MinStockLevel { get; set; }

    [BsonElement("unit")]
    public string Unit { get; set; } = "pcs";

    [BsonElement("lastUpdated")]
    public DateTime LastUpdated { get; set; } = DateTime.UtcNow;

    [BsonElement("createdAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class StockMovement
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = null!;

    [BsonElement("inventoryItemId")]
    public string InventoryItemId { get; set; } = null!;

    [BsonElement("warehouseId")]
    public string WarehouseId { get; set; } = null!;

    [BsonElement("type")]
    public string Type { get; set; } = null!; // Inbound, Outbound, Transfer

    [BsonElement("quantity")]
    public int Quantity { get; set; }

    [BsonElement("referenceId")]
    public string? ReferenceId { get; set; }

    [BsonElement("performedBy")]
    public string PerformedBy { get; set; } = null!;

    [BsonElement("notes")]
    public string? Notes { get; set; }

    [BsonElement("timestamp")]
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
