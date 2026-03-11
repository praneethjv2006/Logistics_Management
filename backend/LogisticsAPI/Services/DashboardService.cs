using LogisticsAPI.Models;
using LogisticsAPI.Models.DTOs;
using MongoDB.Driver;

namespace LogisticsAPI.Services;

public class DashboardService
{
    private readonly IMongoCollection<Warehouse> _warehouses;
    private readonly IMongoCollection<InventoryItem> _inventory;
    private readonly IMongoCollection<Shipment> _shipments;
    private readonly IMongoCollection<User> _users;
    private readonly IMongoCollection<AuditLog> _auditLogs;

    public DashboardService(IMongoDatabase database)
    {
        _warehouses = database.GetCollection<Warehouse>("warehouses");
        _inventory = database.GetCollection<InventoryItem>("inventory");
        _shipments = database.GetCollection<Shipment>("shipments");
        _users = database.GetCollection<User>("users");
        _auditLogs = database.GetCollection<AuditLog>("auditLogs");
    }

    public async Task<DashboardStatsDto> GetStatsAsync(string? warehouseId = null)
    {
        var today = DateTime.UtcNow.Date;

        var warehouseFilter = warehouseId != null
            ? Builders<Warehouse>.Filter.Eq(w => w.Id, warehouseId)
            : Builders<Warehouse>.Filter.Empty;

        var inventoryFilter = warehouseId != null
            ? Builders<InventoryItem>.Filter.Eq(i => i.WarehouseId, warehouseId)
            : Builders<InventoryItem>.Filter.Empty;

        FilterDefinition<Shipment> shipmentFilter;
        if (warehouseId != null)
        {
            shipmentFilter = Builders<Shipment>.Filter.Or(
                Builders<Shipment>.Filter.Eq(s => s.OriginWarehouseId, warehouseId),
                Builders<Shipment>.Filter.Eq(s => s.DestinationWarehouseId, warehouseId)
            );
        }
        else
        {
            shipmentFilter = Builders<Shipment>.Filter.Empty;
        }

        var totalWarehouses = await _warehouses.CountDocumentsAsync(warehouseFilter);
        var totalInventory = await _inventory.CountDocumentsAsync(inventoryFilter);
        var totalShipments = await _shipments.CountDocumentsAsync(shipmentFilter);

        var activeFilter = Builders<Shipment>.Filter.And(
            shipmentFilter,
            Builders<Shipment>.Filter.In(s => s.Status, new[] { "Created", "InTransit", "AtWarehouse", "Dispatched" })
        );
        var activeShipments = await _shipments.CountDocumentsAsync(activeFilter);

        var delayedFilter = Builders<Shipment>.Filter.And(
            shipmentFilter,
            Builders<Shipment>.Filter.Eq(s => s.Status, "Delayed")
        );
        var delayedShipments = await _shipments.CountDocumentsAsync(delayedFilter);

        var deliveredTodayFilter = Builders<Shipment>.Filter.And(
            shipmentFilter,
            Builders<Shipment>.Filter.Eq(s => s.Status, "Delivered"),
            Builders<Shipment>.Filter.Gte(s => s.ActualDelivery, today)
        );
        var deliveredToday = await _shipments.CountDocumentsAsync(deliveredTodayFilter);

        var lowStockFilter = warehouseId != null
            ? Builders<InventoryItem>.Filter.And(
                Builders<InventoryItem>.Filter.Eq(i => i.WarehouseId, warehouseId),
                Builders<InventoryItem>.Filter.Where(i => i.Quantity <= i.MinStockLevel))
            : Builders<InventoryItem>.Filter.Where(i => i.Quantity <= i.MinStockLevel);
        var lowStockItems = await _inventory.CountDocumentsAsync(lowStockFilter);

        var totalUsers = await _users.CountDocumentsAsync(Builders<User>.Filter.Empty);

        // Shipments by status
        var allShipments = await _shipments.Find(shipmentFilter).ToListAsync();
        var shipmentsByStatus = allShipments
            .GroupBy(s => s.Status)
            .Select(g => new ShipmentsByStatusDto { Status = g.Key, Count = g.Count() })
            .ToList();

        // Warehouse occupancy
        var warehouses = await _warehouses.Find(warehouseFilter).ToListAsync();
        var warehouseOccupancy = warehouses.Select(w => new WarehouseOccupancyDto
        {
            WarehouseName = w.Name,
            Capacity = w.Capacity,
            Occupancy = w.CurrentOccupancy,
            Percentage = w.Capacity > 0 ? Math.Round((double)w.CurrentOccupancy / w.Capacity * 100, 1) : 0
        }).ToList();

        // Recent activities
        var recentLogs = await _auditLogs.Find(Builders<AuditLog>.Filter.Empty)
            .SortByDescending(a => a.Timestamp)
            .Limit(10)
            .ToListAsync();

        var recentActivities = recentLogs.Select(a => new RecentActivityDto
        {
            Action = a.Action,
            Details = a.Details ?? "",
            PerformedBy = a.PerformedByName,
            Timestamp = a.Timestamp
        }).ToList();

        return new DashboardStatsDto
        {
            TotalWarehouses = (int)totalWarehouses,
            TotalInventoryItems = (int)totalInventory,
            TotalShipments = (int)totalShipments,
            ActiveShipments = (int)activeShipments,
            DelayedShipments = (int)delayedShipments,
            DeliveredToday = (int)deliveredToday,
            LowStockItems = (int)lowStockItems,
            TotalUsers = (int)totalUsers,
            ShipmentsByStatus = shipmentsByStatus,
            WarehouseOccupancy = warehouseOccupancy,
            RecentActivities = recentActivities
        };
    }

    public async Task<List<MonthlyReportDto>> GetMonthlyReportAsync(int months = 6, string? warehouseId = null)
    {
        var result = new List<MonthlyReportDto>();
        var now = DateTime.UtcNow;

        for (int i = months - 1; i >= 0; i--)
        {
            var startDate = new DateTime(now.Year, now.Month, 1).AddMonths(-i);
            var endDate = startDate.AddMonths(1);

            FilterDefinition<Shipment> baseFilter;
            if (warehouseId != null)
            {
                baseFilter = Builders<Shipment>.Filter.And(
                    Builders<Shipment>.Filter.Or(
                        Builders<Shipment>.Filter.Eq(s => s.OriginWarehouseId, warehouseId),
                        Builders<Shipment>.Filter.Eq(s => s.DestinationWarehouseId, warehouseId)
                    ),
                    Builders<Shipment>.Filter.Gte(s => s.CreatedAt, startDate),
                    Builders<Shipment>.Filter.Lt(s => s.CreatedAt, endDate)
                );
            }
            else
            {
                baseFilter = Builders<Shipment>.Filter.And(
                    Builders<Shipment>.Filter.Gte(s => s.CreatedAt, startDate),
                    Builders<Shipment>.Filter.Lt(s => s.CreatedAt, endDate)
                );
            }

            var shipments = await _shipments.Find(baseFilter).ToListAsync();

            result.Add(new MonthlyReportDto
            {
                Month = startDate.ToString("MMM yyyy"),
                TotalShipments = shipments.Count,
                Delivered = shipments.Count(s => s.Status == "Delivered"),
                Delayed = shipments.Count(s => s.Status == "Delayed" || s.DelayReason != null),
                InboundMovements = shipments.Count(s => s.Type == "Inbound"),
                OutboundMovements = shipments.Count(s => s.Type == "Outbound" || s.Type == "LastMile")
            });
        }

        return result;
    }
}
