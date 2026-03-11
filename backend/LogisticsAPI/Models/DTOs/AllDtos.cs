using System.ComponentModel.DataAnnotations;

namespace LogisticsAPI.Models.DTOs;

// Auth DTOs
public class LoginDto
{
    [Required, EmailAddress]
    public string Email { get; set; } = null!;

    [Required, MinLength(6)]
    public string Password { get; set; } = null!;
}

public class DemoLoginDto
{
    [Required]
    public string UserId { get; set; } = null!;
}

public class RegisterDto
{
    [Required]
    public string FullName { get; set; } = null!;

    [Required, EmailAddress]
    public string Email { get; set; } = null!;

    [Required, MinLength(6)]
    public string Password { get; set; } = null!;

    [Required]
    public string Role { get; set; } = null!;

    public string? AssignedWarehouseId { get; set; }
    public string? City { get; set; }
}

public class AuthResponseDto
{
    public string Token { get; set; } = null!;
    public UserDto User { get; set; } = null!;
}

public class DemoAccessResponseDto
{
    public List<DemoWarehouseDto> Warehouses { get; set; } = new();
    public List<DemoUserAccessDto> Users { get; set; } = new();
}

public class DemoWarehouseDto
{
    public string Id { get; set; } = null!;
    public string Name { get; set; } = null!;
    public string City { get; set; } = null!;
}

public class DemoUserAccessDto
{
    public string Id { get; set; } = null!;
    public string FullName { get; set; } = null!;
    public string Role { get; set; } = null!;
    public string? AssignedWarehouseId { get; set; }
    public string? WarehouseName { get; set; }
    public string? City { get; set; }
}

public class UserDto
{
    public string Id { get; set; } = null!;
    public string FullName { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Role { get; set; } = null!;
    public string? AssignedWarehouseId { get; set; }
    public string? City { get; set; }
    public bool IsActive { get; set; }
}

// Warehouse DTOs
public class CreateWarehouseDto
{
    [Required]
    public string Name { get; set; } = null!;

    [Required]
    public string City { get; set; } = null!;

    [Required]
    public string Address { get; set; } = null!;

    [Range(1, int.MaxValue)]
    public int Capacity { get; set; }

    public string? ManagerId { get; set; }
}

public class UpdateWarehouseDto
{
    public string? Name { get; set; }
    public string? City { get; set; }
    public string? Address { get; set; }
    public int? Capacity { get; set; }
    public string? ManagerId { get; set; }
    public bool? IsActive { get; set; }
}

// Inventory DTOs
public class CreateInventoryDto
{
    [Required]
    public string SKU { get; set; } = null!;

    [Required]
    public string Name { get; set; } = null!;

    public string? Description { get; set; }

    [Required]
    public string Category { get; set; } = null!;

    [Required]
    public string WarehouseId { get; set; } = null!;

    [Range(0, int.MaxValue)]
    public int Quantity { get; set; }

    [Range(0, int.MaxValue)]
    public int MinStockLevel { get; set; }

    public string Unit { get; set; } = "pcs";
}

public class UpdateInventoryDto
{
    public string? Name { get; set; }
    public string? Description { get; set; }
    public string? Category { get; set; }
    public int? Quantity { get; set; }
    public int? MinStockLevel { get; set; }
    public string? Unit { get; set; }
}

public class StockMovementDto
{
    [Required]
    public string InventoryItemId { get; set; } = null!;

    [Required]
    public string WarehouseId { get; set; } = null!;

    [Required]
    public string Type { get; set; } = null!; // Inbound, Outbound, Transfer

    [Range(1, int.MaxValue)]
    public int Quantity { get; set; }

    public string? ReferenceId { get; set; }
    public string? Notes { get; set; }
}

// Shipment DTOs
public class CreateShipmentDto
{
    [Required]
    public string Type { get; set; } = null!; // Inbound, Outbound, LastMile

    public string? OriginWarehouseId { get; set; }
    public string? DestinationWarehouseId { get; set; }

    [Required]
    public string ClientName { get; set; } = null!;

    public string? ClientContact { get; set; }
    public string? DeliveryAddress { get; set; }

    public List<ShipmentItemDto> Items { get; set; } = new();
    public string? AssignedTo { get; set; }
    public DateTime? EstimatedDelivery { get; set; }
    public string? Notes { get; set; }
}

public class ShipmentItemDto
{
    [Required]
    public string InventoryItemId { get; set; } = null!;

    [Required]
    public string Name { get; set; } = null!;

    [Range(1, int.MaxValue)]
    public int Quantity { get; set; }
}

public class UpdateShipmentStatusDto
{
    [Required]
    public string Status { get; set; } = null!;

    public string? Reason { get; set; }
}

// Dashboard DTOs
public class DashboardStatsDto
{
    public int TotalWarehouses { get; set; }
    public int TotalInventoryItems { get; set; }
    public int TotalShipments { get; set; }
    public int ActiveShipments { get; set; }
    public int DelayedShipments { get; set; }
    public int DeliveredToday { get; set; }
    public int LowStockItems { get; set; }
    public int TotalUsers { get; set; }
    public List<ShipmentsByStatusDto> ShipmentsByStatus { get; set; } = new();
    public List<WarehouseOccupancyDto> WarehouseOccupancy { get; set; } = new();
    public List<RecentActivityDto> RecentActivities { get; set; } = new();
}

public class ShipmentsByStatusDto
{
    public string Status { get; set; } = null!;
    public int Count { get; set; }
}

public class WarehouseOccupancyDto
{
    public string WarehouseName { get; set; } = null!;
    public int Capacity { get; set; }
    public int Occupancy { get; set; }
    public double Percentage { get; set; }
}

public class RecentActivityDto
{
    public string Action { get; set; } = null!;
    public string Details { get; set; } = null!;
    public string PerformedBy { get; set; } = null!;
    public DateTime Timestamp { get; set; }
}

// Report DTOs
public class ReportRequestDto
{
    public string ReportType { get; set; } = null!; // inventory, shipments, audit, performance
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? WarehouseId { get; set; }
}

public class MonthlyReportDto
{
    public string Month { get; set; } = null!;
    public int TotalShipments { get; set; }
    public int Delivered { get; set; }
    public int Delayed { get; set; }
    public int InboundMovements { get; set; }
    public int OutboundMovements { get; set; }
}
