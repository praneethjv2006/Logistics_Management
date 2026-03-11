using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace LogisticsAPI.Models;

public class User
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = null!;

    [BsonElement("fullName")]
    public string FullName { get; set; } = null!;

    [BsonElement("email")]
    public string Email { get; set; } = null!;

    [BsonElement("passwordHash")]
    public string PasswordHash { get; set; } = null!;

    [BsonElement("role")]
    public string Role { get; set; } = null!; // OperationsHead, WarehouseManager, GroundStaff, AuditAccounts

    [BsonElement("assignedWarehouseId")]
    public string? AssignedWarehouseId { get; set; }

    [BsonElement("city")]
    public string? City { get; set; }

    [BsonElement("isActive")]
    public bool IsActive { get; set; } = true;

    [BsonElement("createdAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("lastLogin")]
    public DateTime? LastLogin { get; set; }
}

public static class UserRoles
{
    public const string OperationsHead = "OperationsHead";
    public const string WarehouseManager = "WarehouseManager";
    public const string GroundStaff = "GroundStaff";
    public const string AuditAccounts = "AuditAccounts";

    public static readonly string[] All = { OperationsHead, WarehouseManager, GroundStaff, AuditAccounts };
}
