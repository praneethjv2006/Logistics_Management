using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace LogisticsAPI.Models;

public class Shipment
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = null!;

    [BsonElement("trackingId")]
    public string TrackingId { get; set; } = null!;

    [BsonElement("type")]
    public string Type { get; set; } = null!; // Inbound, Outbound, LastMile

    [BsonElement("status")]
    public string Status { get; set; } = "Created"; // Created, InTransit, AtWarehouse, Dispatched, Delivered, Delayed, Cancelled

    [BsonElement("originWarehouseId")]
    public string? OriginWarehouseId { get; set; }

    [BsonElement("destinationWarehouseId")]
    public string? DestinationWarehouseId { get; set; }

    [BsonElement("clientName")]
    public string ClientName { get; set; } = null!;

    [BsonElement("clientContact")]
    public string? ClientContact { get; set; }

    [BsonElement("deliveryAddress")]
    public string? DeliveryAddress { get; set; }

    [BsonElement("items")]
    public List<ShipmentItem> Items { get; set; } = new();

    [BsonElement("assignedTo")]
    public string? AssignedTo { get; set; }

    [BsonElement("delayReason")]
    public string? DelayReason { get; set; }

    [BsonElement("notes")]
    public string? Notes { get; set; }

    [BsonElement("createdBy")]
    public string CreatedBy { get; set; } = null!;

    [BsonElement("createdAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("updatedAt")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("estimatedDelivery")]
    public DateTime? EstimatedDelivery { get; set; }

    [BsonElement("actualDelivery")]
    public DateTime? ActualDelivery { get; set; }

    [BsonElement("statusHistory")]
    public List<StatusChange> StatusHistory { get; set; } = new();
}

public class ShipmentItem
{
    [BsonElement("inventoryItemId")]
    public string InventoryItemId { get; set; } = null!;

    [BsonElement("name")]
    public string Name { get; set; } = null!;

    [BsonElement("quantity")]
    public int Quantity { get; set; }
}

public class StatusChange
{
    [BsonElement("fromStatus")]
    public string FromStatus { get; set; } = null!;

    [BsonElement("toStatus")]
    public string ToStatus { get; set; } = null!;

    [BsonElement("changedBy")]
    public string ChangedBy { get; set; } = null!;

    [BsonElement("reason")]
    public string? Reason { get; set; }

    [BsonElement("timestamp")]
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
