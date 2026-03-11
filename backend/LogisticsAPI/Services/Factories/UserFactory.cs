using LogisticsAPI.Models;
using LogisticsAPI.Models.DTOs;

namespace LogisticsAPI.Services.Factories;

// Factory Pattern - Creates users with proper defaults based on role
public static class UserFactory
{
    public static User Create(RegisterDto dto, string passwordHash)
    {
        var user = new User
        {
            FullName = dto.FullName,
            Email = dto.Email,
            PasswordHash = passwordHash,
            Role = dto.Role,
            City = dto.City,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        // Role-specific defaults
        switch (dto.Role)
        {
            case UserRoles.WarehouseManager:
                user.AssignedWarehouseId = dto.AssignedWarehouseId;
                break;
            case UserRoles.GroundStaff:
                user.AssignedWarehouseId = dto.AssignedWarehouseId;
                break;
        }

        return user;
    }

    public static UserDto ToDto(User user) => new()
    {
        Id = user.Id,
        FullName = user.FullName,
        Email = user.Email,
        Role = user.Role,
        AssignedWarehouseId = user.AssignedWarehouseId,
        City = user.City,
        IsActive = user.IsActive
    };
}
