using Microsoft.Extensions.Logging;

namespace LogisticsAPI.Services.Observers;

// Observer Pattern - Notification Observer for alerts
public class NotificationObserver : IEventObserver
{
    private readonly ILogger<NotificationObserver> _logger;

    public NotificationObserver(ILogger<NotificationObserver> logger)
    {
        _logger = logger;
    }

    public Task OnEventAsync(SystemEvent systemEvent)
    {
        switch (systemEvent.Type)
        {
            case EventType.ShipmentDelayed:
                _logger.LogWarning("ALERT: Shipment {EntityId} has been delayed. Reason: {Details}",
                    systemEvent.EntityId, systemEvent.Details);
                break;

            case EventType.LowStockAlert:
                _logger.LogWarning("ALERT: Low stock detected for item {EntityId} at warehouse. {Details}",
                    systemEvent.EntityId, systemEvent.Details);
                break;

            case EventType.ShipmentDelivered:
                _logger.LogInformation("Shipment {EntityId} has been delivered. {Details}",
                    systemEvent.EntityId, systemEvent.Details);
                break;

            default:
                _logger.LogInformation("Event: {Type} on {EntityType} {EntityId} by {PerformedBy}",
                    systemEvent.Type, systemEvent.EntityType, systemEvent.EntityId, systemEvent.PerformedByName);
                break;
        }

        return Task.CompletedTask;
    }
}
