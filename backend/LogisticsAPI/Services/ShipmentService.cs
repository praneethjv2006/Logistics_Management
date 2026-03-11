using LogisticsAPI.Models;
using LogisticsAPI.Models.DTOs;
using LogisticsAPI.Services.Factories;
using LogisticsAPI.Services.Observers;
using MongoDB.Driver;

namespace LogisticsAPI.Services;

public class ShipmentService
{
    private readonly IMongoCollection<Shipment> _shipments;
    private readonly EventManager _eventManager;

    private static readonly HashSet<string> ValidStatuses = new()
    {
        "Created", "InTransit", "AtWarehouse", "Dispatched", "Delivered", "Delayed", "Cancelled"
    };

    // Strategy Pattern - valid status transitions
    private static readonly Dictionary<string, HashSet<string>> ValidTransitions = new()
    {
        ["Created"] = new() { "InTransit", "Cancelled" },
        ["InTransit"] = new() { "AtWarehouse", "Delayed", "Cancelled" },
        ["AtWarehouse"] = new() { "Dispatched", "Delayed", "Cancelled" },
        ["Dispatched"] = new() { "Delivered", "Delayed", "Cancelled" },
        ["Delayed"] = new() { "InTransit", "AtWarehouse", "Dispatched", "Cancelled" }
    };

    public ShipmentService(IMongoDatabase database, EventManager eventManager)
    {
        _shipments = database.GetCollection<Shipment>("shipments");
        _eventManager = eventManager;
    }

    public async Task<List<Shipment>> GetAllAsync(string? status = null, string? type = null, string? warehouseId = null)
    {
        var filterBuilder = Builders<Shipment>.Filter;
        var filters = new List<FilterDefinition<Shipment>>();

        if (status != null) filters.Add(filterBuilder.Eq(s => s.Status, status));
        if (type != null) filters.Add(filterBuilder.Eq(s => s.Type, type));
        if (warehouseId != null)
        {
            filters.Add(filterBuilder.Or(
                filterBuilder.Eq(s => s.OriginWarehouseId, warehouseId),
                filterBuilder.Eq(s => s.DestinationWarehouseId, warehouseId)
            ));
        }

        var filter = filters.Count > 0 ? filterBuilder.And(filters) : filterBuilder.Empty;
        return await _shipments.Find(filter).SortByDescending(s => s.CreatedAt).ToListAsync();
    }

    public async Task<Shipment> GetByIdAsync(string id)
    {
        return await _shipments.Find(s => s.Id == id).FirstOrDefaultAsync()
            ?? throw new KeyNotFoundException("Shipment not found");
    }

    public async Task<Shipment?> GetByTrackingIdAsync(string trackingId)
    {
        return await _shipments.Find(s => s.TrackingId == trackingId).FirstOrDefaultAsync();
    }

    public async Task<Shipment> CreateAsync(CreateShipmentDto dto, string userId, string userName)
    {
        var shipment = ShipmentFactory.Create(dto, userId);
        await _shipments.InsertOneAsync(shipment);

        await _eventManager.NotifyAsync(new SystemEvent
        {
            Type = EventType.ShipmentCreated,
            EntityId = shipment.Id,
            EntityType = "Shipment",
            PerformedBy = userId,
            PerformedByName = userName,
            Details = $"Shipment {shipment.TrackingId} created for {shipment.ClientName} ({shipment.Type})"
        });

        return shipment;
    }

    public async Task<Shipment> UpdateStatusAsync(string id, UpdateShipmentStatusDto dto, string userId, string userName)
    {
        var shipment = await GetByIdAsync(id);

        if (!ValidStatuses.Contains(dto.Status))
            throw new InvalidOperationException($"Invalid status: {dto.Status}");

        if (shipment.Status == "Delivered" || shipment.Status == "Cancelled")
            throw new InvalidOperationException($"Cannot change status from {shipment.Status}");

        if (ValidTransitions.ContainsKey(shipment.Status) && !ValidTransitions[shipment.Status].Contains(dto.Status))
            throw new InvalidOperationException($"Cannot transition from {shipment.Status} to {dto.Status}");

        var statusChange = new StatusChange
        {
            FromStatus = shipment.Status,
            ToStatus = dto.Status,
            ChangedBy = userId,
            Reason = dto.Reason,
            Timestamp = DateTime.UtcNow
        };

        var updateDef = Builders<Shipment>.Update
            .Set(s => s.Status, dto.Status)
            .Set(s => s.UpdatedAt, DateTime.UtcNow)
            .Push(s => s.StatusHistory, statusChange);

        if (dto.Status == "Delayed")
            updateDef = updateDef.Set(s => s.DelayReason, dto.Reason);

        if (dto.Status == "Delivered")
            updateDef = updateDef.Set(s => s.ActualDelivery, DateTime.UtcNow);

        await _shipments.UpdateOneAsync(s => s.Id == id, updateDef);

        // Fire appropriate events
        var eventType = dto.Status switch
        {
            "Delayed" => EventType.ShipmentDelayed,
            "Delivered" => EventType.ShipmentDelivered,
            _ => EventType.ShipmentStatusChanged
        };

        await _eventManager.NotifyAsync(new SystemEvent
        {
            Type = eventType,
            EntityId = shipment.Id,
            EntityType = "Shipment",
            PerformedBy = userId,
            PerformedByName = userName,
            Details = $"Shipment {shipment.TrackingId} status changed: {shipment.Status} → {dto.Status}" +
                      (dto.Reason != null ? $" (Reason: {dto.Reason})" : "")
        });

        return await GetByIdAsync(id);
    }

    public async Task<Shipment> AssignShipmentAsync(string id, string assignedTo, string userId, string userName)
    {
        var update = Builders<Shipment>.Update
            .Set(s => s.AssignedTo, assignedTo)
            .Set(s => s.UpdatedAt, DateTime.UtcNow);

        await _shipments.UpdateOneAsync(s => s.Id == id, update);
        return await GetByIdAsync(id);
    }

    public async Task<long> GetCountByStatusAsync(string status)
    {
        return await _shipments.CountDocumentsAsync(s => s.Status == status);
    }

    public async Task<long> GetDeliveredTodayCountAsync()
    {
        var today = DateTime.UtcNow.Date;
        return await _shipments.CountDocumentsAsync(s =>
            s.Status == "Delivered" && s.ActualDelivery >= today);
    }
}
