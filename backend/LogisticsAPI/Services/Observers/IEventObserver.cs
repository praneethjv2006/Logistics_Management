namespace LogisticsAPI.Services.Observers;

// Observer Pattern - Event types for the system
public enum EventType
{
    InventoryUpdated,
    ShipmentCreated,
    ShipmentStatusChanged,
    ShipmentDelayed,
    ShipmentDelivered,
    UserLoggedIn,
    WarehouseCreated,
    StockMovementRecorded,
    LowStockAlert
}

public class SystemEvent
{
    public EventType Type { get; set; }
    public string EntityId { get; set; } = null!;
    public string EntityType { get; set; } = null!;
    public string PerformedBy { get; set; } = null!;
    public string PerformedByName { get; set; } = null!;
    public string Details { get; set; } = null!;
    public object? Data { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}

// Observer interface
public interface IEventObserver
{
    Task OnEventAsync(SystemEvent systemEvent);
}
