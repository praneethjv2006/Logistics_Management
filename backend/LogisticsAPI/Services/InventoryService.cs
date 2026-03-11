using LogisticsAPI.Models;
using LogisticsAPI.Models.DTOs;
using LogisticsAPI.Services.Observers;
using MongoDB.Driver;

namespace LogisticsAPI.Services;

public class InventoryService
{
    private readonly IMongoCollection<InventoryItem> _inventory;
    private readonly IMongoCollection<StockMovement> _movements;
    private readonly WarehouseService _warehouseService;
    private readonly EventManager _eventManager;

    public InventoryService(IMongoDatabase database, WarehouseService warehouseService, EventManager eventManager)
    {
        _inventory = database.GetCollection<InventoryItem>("inventory");
        _movements = database.GetCollection<StockMovement>("stockMovements");
        _warehouseService = warehouseService;
        _eventManager = eventManager;
    }

    public async Task<List<InventoryItem>> GetAllAsync(string? warehouseId = null)
    {
        if (warehouseId != null)
            return await _inventory.Find(i => i.WarehouseId == warehouseId).ToListAsync();
        return await _inventory.Find(_ => true).ToListAsync();
    }

    public async Task<InventoryItem> GetByIdAsync(string id)
    {
        return await _inventory.Find(i => i.Id == id).FirstOrDefaultAsync()
            ?? throw new KeyNotFoundException("Inventory item not found");
    }

    public async Task<List<InventoryItem>> GetLowStockAsync(string? warehouseId = null)
    {
        var filter = warehouseId != null
            ? Builders<InventoryItem>.Filter.And(
                Builders<InventoryItem>.Filter.Eq(i => i.WarehouseId, warehouseId),
                Builders<InventoryItem>.Filter.Where(i => i.Quantity <= i.MinStockLevel))
            : Builders<InventoryItem>.Filter.Where(i => i.Quantity <= i.MinStockLevel);

        return await _inventory.Find(filter).ToListAsync();
    }

    public async Task<InventoryItem> CreateAsync(CreateInventoryDto dto, string userId, string userName)
    {
        var item = new InventoryItem
        {
            SKU = dto.SKU,
            Name = dto.Name,
            Description = dto.Description,
            Category = dto.Category,
            WarehouseId = dto.WarehouseId,
            Quantity = dto.Quantity,
            MinStockLevel = dto.MinStockLevel,
            Unit = dto.Unit,
            CreatedAt = DateTime.UtcNow,
            LastUpdated = DateTime.UtcNow
        };

        await _inventory.InsertOneAsync(item);

        await _warehouseService.UpdateOccupancyAsync(dto.WarehouseId, dto.Quantity);

        await _eventManager.NotifyAsync(new SystemEvent
        {
            Type = EventType.InventoryUpdated,
            EntityId = item.Id,
            EntityType = "Inventory",
            PerformedBy = userId,
            PerformedByName = userName,
            Details = $"New item '{item.Name}' (SKU: {item.SKU}) added with quantity {item.Quantity}"
        });

        return item;
    }

    public async Task<InventoryItem> UpdateAsync(string id, UpdateInventoryDto dto, string userId, string userName)
    {
        var updateDefs = new List<UpdateDefinition<InventoryItem>>();

        if (dto.Name != null) updateDefs.Add(Builders<InventoryItem>.Update.Set(i => i.Name, dto.Name));
        if (dto.Description != null) updateDefs.Add(Builders<InventoryItem>.Update.Set(i => i.Description, dto.Description));
        if (dto.Category != null) updateDefs.Add(Builders<InventoryItem>.Update.Set(i => i.Category, dto.Category));
        if (dto.MinStockLevel.HasValue) updateDefs.Add(Builders<InventoryItem>.Update.Set(i => i.MinStockLevel, dto.MinStockLevel.Value));
        if (dto.Unit != null) updateDefs.Add(Builders<InventoryItem>.Update.Set(i => i.Unit, dto.Unit));

        if (dto.Quantity.HasValue)
        {
            var currentItem = await GetByIdAsync(id);
            var diff = dto.Quantity.Value - currentItem.Quantity;
            updateDefs.Add(Builders<InventoryItem>.Update.Set(i => i.Quantity, dto.Quantity.Value));
            await _warehouseService.UpdateOccupancyAsync(currentItem.WarehouseId, diff);
        }

        updateDefs.Add(Builders<InventoryItem>.Update.Set(i => i.LastUpdated, DateTime.UtcNow));

        var update = Builders<InventoryItem>.Update.Combine(updateDefs);
        await _inventory.UpdateOneAsync(i => i.Id == id, update);

        var updatedItem = await GetByIdAsync(id);

        // Check low stock
        if (updatedItem.Quantity <= updatedItem.MinStockLevel)
        {
            await _eventManager.NotifyAsync(new SystemEvent
            {
                Type = EventType.LowStockAlert,
                EntityId = updatedItem.Id,
                EntityType = "Inventory",
                PerformedBy = userId,
                PerformedByName = userName,
                Details = $"Low stock alert: '{updatedItem.Name}' has {updatedItem.Quantity} {updatedItem.Unit} (min: {updatedItem.MinStockLevel})"
            });
        }

        return updatedItem;
    }

    public async Task<StockMovement> RecordMovementAsync(StockMovementDto dto, string userId, string userName)
    {
        var item = await GetByIdAsync(dto.InventoryItemId);

        int quantityChange = dto.Type == "Outbound" ? -dto.Quantity : dto.Quantity;

        if (dto.Type == "Outbound" && item.Quantity < dto.Quantity)
            throw new InvalidOperationException("Insufficient stock for outbound movement");

        var movement = new StockMovement
        {
            InventoryItemId = dto.InventoryItemId,
            WarehouseId = dto.WarehouseId,
            Type = dto.Type,
            Quantity = dto.Quantity,
            ReferenceId = dto.ReferenceId,
            PerformedBy = userId,
            Notes = dto.Notes,
            Timestamp = DateTime.UtcNow
        };

        await _movements.InsertOneAsync(movement);

        // Update inventory quantity
        var update = Builders<InventoryItem>.Update
            .Inc(i => i.Quantity, quantityChange)
            .Set(i => i.LastUpdated, DateTime.UtcNow);
        await _inventory.UpdateOneAsync(i => i.Id == dto.InventoryItemId, update);

        await _warehouseService.UpdateOccupancyAsync(dto.WarehouseId, quantityChange);

        await _eventManager.NotifyAsync(new SystemEvent
        {
            Type = EventType.StockMovementRecorded,
            EntityId = movement.Id,
            EntityType = "StockMovement",
            PerformedBy = userId,
            PerformedByName = userName,
            Details = $"{dto.Type} movement of {dto.Quantity} units for item '{item.Name}'"
        });

        // Check low stock after outbound
        if (dto.Type == "Outbound")
        {
            var updatedItem = await GetByIdAsync(dto.InventoryItemId);
            if (updatedItem.Quantity <= updatedItem.MinStockLevel)
            {
                await _eventManager.NotifyAsync(new SystemEvent
                {
                    Type = EventType.LowStockAlert,
                    EntityId = updatedItem.Id,
                    EntityType = "Inventory",
                    PerformedBy = userId,
                    PerformedByName = userName,
                    Details = $"Low stock: '{updatedItem.Name}' at {updatedItem.Quantity} {updatedItem.Unit}"
                });
            }
        }

        return movement;
    }

    public async Task<List<StockMovement>> GetMovementsAsync(string? warehouseId = null, DateTime? from = null, DateTime? to = null)
    {
        var filterBuilder = Builders<StockMovement>.Filter;
        var filters = new List<FilterDefinition<StockMovement>>();

        if (warehouseId != null)
            filters.Add(filterBuilder.Eq(m => m.WarehouseId, warehouseId));
        if (from.HasValue)
            filters.Add(filterBuilder.Gte(m => m.Timestamp, from.Value));
        if (to.HasValue)
            filters.Add(filterBuilder.Lte(m => m.Timestamp, to.Value));

        var filter = filters.Count > 0 ? filterBuilder.And(filters) : filterBuilder.Empty;
        return await _movements.Find(filter).SortByDescending(m => m.Timestamp).Limit(200).ToListAsync();
    }
}
