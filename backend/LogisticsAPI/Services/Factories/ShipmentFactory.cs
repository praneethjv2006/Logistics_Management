using LogisticsAPI.Models;
using LogisticsAPI.Models.DTOs;

namespace LogisticsAPI.Services.Factories;

// Factory Pattern - Creates shipments with tracking IDs and proper defaults
public static class ShipmentFactory
{
    private static int _counter = 0;

    public static Shipment Create(CreateShipmentDto dto, string createdBy)
    {
        var trackingId = GenerateTrackingId(dto.Type);

        return new Shipment
        {
            TrackingId = trackingId,
            Type = dto.Type,
            Status = "Created",
            OriginWarehouseId = dto.OriginWarehouseId,
            DestinationWarehouseId = dto.DestinationWarehouseId,
            ClientName = dto.ClientName,
            ClientContact = dto.ClientContact,
            DeliveryAddress = dto.DeliveryAddress,
            Items = dto.Items.Select(i => new ShipmentItem
            {
                InventoryItemId = i.InventoryItemId,
                Name = i.Name,
                Quantity = i.Quantity
            }).ToList(),
            AssignedTo = dto.AssignedTo,
            CreatedBy = createdBy,
            EstimatedDelivery = dto.EstimatedDelivery,
            Notes = dto.Notes,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
            StatusHistory = new List<StatusChange>
            {
                new StatusChange
                {
                    FromStatus = "",
                    ToStatus = "Created",
                    ChangedBy = createdBy,
                    Reason = "Shipment created",
                    Timestamp = DateTime.UtcNow
                }
            }
        };
    }

    private static string GenerateTrackingId(string type)
    {
        var prefix = type switch
        {
            "Inbound" => "IN",
            "Outbound" => "OUT",
            "LastMile" => "LM",
            _ => "SH"
        };

        Interlocked.Increment(ref _counter);
        return $"{prefix}-{DateTime.UtcNow:yyyyMMdd}-{_counter:D5}";
    }
}
