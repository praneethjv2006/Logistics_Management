using LogisticsAPI.Models;
using LogisticsAPI.Models.DTOs;
using LogisticsAPI.Services.Observers;
using MongoDB.Driver;

namespace LogisticsAPI.Services;

public class WarehouseService
{
    private readonly IMongoCollection<Warehouse> _warehouses;
    private readonly EventManager _eventManager;

    public WarehouseService(IMongoDatabase database, EventManager eventManager)
    {
        _warehouses = database.GetCollection<Warehouse>("warehouses");
        _eventManager = eventManager;
    }

    public async Task<List<Warehouse>> GetAllAsync()
    {
        return await _warehouses.Find(_ => true).ToListAsync();
    }

    public async Task<Warehouse> GetByIdAsync(string id)
    {
        return await _warehouses.Find(w => w.Id == id).FirstOrDefaultAsync()
            ?? throw new KeyNotFoundException("Warehouse not found");
    }

    public async Task<List<Warehouse>> GetByCityAsync(string city)
    {
        return await _warehouses.Find(w => w.City == city).ToListAsync();
    }

    public async Task<Warehouse> CreateAsync(CreateWarehouseDto dto, string userId, string userName)
    {
        var warehouse = new Warehouse
        {
            Name = dto.Name,
            City = dto.City,
            Address = dto.Address,
            Capacity = dto.Capacity,
            CurrentOccupancy = 0,
            ManagerId = dto.ManagerId,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        await _warehouses.InsertOneAsync(warehouse);

        await _eventManager.NotifyAsync(new SystemEvent
        {
            Type = EventType.WarehouseCreated,
            EntityId = warehouse.Id,
            EntityType = "Warehouse",
            PerformedBy = userId,
            PerformedByName = userName,
            Details = $"Warehouse '{warehouse.Name}' created in {warehouse.City}"
        });

        return warehouse;
    }

    public async Task<Warehouse> UpdateAsync(string id, UpdateWarehouseDto dto, string userId, string userName)
    {
        var updateDef = new List<UpdateDefinition<Warehouse>>();

        if (dto.Name != null) updateDef.Add(Builders<Warehouse>.Update.Set(w => w.Name, dto.Name));
        if (dto.City != null) updateDef.Add(Builders<Warehouse>.Update.Set(w => w.City, dto.City));
        if (dto.Address != null) updateDef.Add(Builders<Warehouse>.Update.Set(w => w.Address, dto.Address));
        if (dto.Capacity.HasValue) updateDef.Add(Builders<Warehouse>.Update.Set(w => w.Capacity, dto.Capacity.Value));
        if (dto.ManagerId != null) updateDef.Add(Builders<Warehouse>.Update.Set(w => w.ManagerId, dto.ManagerId));
        if (dto.IsActive.HasValue) updateDef.Add(Builders<Warehouse>.Update.Set(w => w.IsActive, dto.IsActive.Value));

        if (updateDef.Count > 0)
        {
            var update = Builders<Warehouse>.Update.Combine(updateDef);
            await _warehouses.UpdateOneAsync(w => w.Id == id, update);
        }

        return await GetByIdAsync(id);
    }

    public async Task UpdateOccupancyAsync(string id, int change)
    {
        var update = Builders<Warehouse>.Update.Inc(w => w.CurrentOccupancy, change);
        await _warehouses.UpdateOneAsync(w => w.Id == id, update);
    }
}
