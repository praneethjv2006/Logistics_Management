using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using LogisticsAPI.Models;
using LogisticsAPI.Models.DTOs;
using LogisticsAPI.Services.Factories;
using LogisticsAPI.Services.Observers;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;

namespace LogisticsAPI.Services;

public class AuthService
{
    private readonly IMongoCollection<User> _users;
    private readonly IMongoCollection<Warehouse> _warehouses;
    private readonly JwtSettings _jwtSettings;
    private readonly EventManager _eventManager;

    public AuthService(IMongoDatabase database, IOptions<JwtSettings> jwtSettings, EventManager eventManager)
    {
        _users = database.GetCollection<User>("users");
        _warehouses = database.GetCollection<Warehouse>("warehouses");
        _jwtSettings = jwtSettings.Value;
        _eventManager = eventManager;

        // Create unique index on email
        var indexKeys = Builders<User>.IndexKeys.Ascending(u => u.Email);
        var indexOptions = new CreateIndexOptions { Unique = true };
        _users.Indexes.CreateOne(new CreateIndexModel<User>(indexKeys, indexOptions));
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterDto dto)
    {
        var existing = await _users.Find(u => u.Email == dto.Email).FirstOrDefaultAsync();
        if (existing != null)
            throw new InvalidOperationException("Email already registered");

        if (!UserRoles.All.Contains(dto.Role))
            throw new InvalidOperationException("Invalid role");

        var passwordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
        var user = UserFactory.Create(dto, passwordHash);

        await _users.InsertOneAsync(user);

        var token = GenerateJwtToken(user);

        return new AuthResponseDto
        {
            Token = token,
            User = UserFactory.ToDto(user)
        };
    }

    public async Task<DemoAccessResponseDto> GetDemoAccessAsync()
    {
        await EnsureDemoDataAsync();

        var warehouses = await _warehouses.Find(w => w.IsActive)
            .SortBy(w => w.City)
            .ThenBy(w => w.Name)
            .ToListAsync();

        var warehouseLookup = warehouses.ToDictionary(w => w.Id, w => w.Name);

        var users = await _users.Find(u => u.IsActive)
            .SortBy(u => u.Role)
            .ThenBy(u => u.FullName)
            .ToListAsync();

        return new DemoAccessResponseDto
        {
            Warehouses = warehouses.Select(w => new DemoWarehouseDto
            {
                Id = w.Id,
                Name = w.Name,
                City = w.City
            }).ToList(),
            Users = users.Select(u => new DemoUserAccessDto
            {
                Id = u.Id,
                FullName = u.FullName,
                Role = u.Role,
                AssignedWarehouseId = u.AssignedWarehouseId,
                WarehouseName = u.AssignedWarehouseId != null && warehouseLookup.TryGetValue(u.AssignedWarehouseId, out var warehouseName)
                    ? warehouseName
                    : null,
                City = u.City
            }).ToList()
        };
    }

    public async Task<AuthResponseDto> DemoLoginAsync(DemoLoginDto dto)
    {
        await EnsureDemoDataAsync();

        var user = await _users.Find(u => u.Id == dto.UserId).FirstOrDefaultAsync()
            ?? throw new InvalidOperationException("Selected user was not found");

        if (!user.IsActive)
            throw new InvalidOperationException("Selected user is inactive");

        var update = Builders<User>.Update.Set(u => u.LastLogin, DateTime.UtcNow);
        await _users.UpdateOneAsync(u => u.Id == user.Id, update);

        await _eventManager.NotifyAsync(new SystemEvent
        {
            Type = EventType.UserLoggedIn,
            EntityId = user.Id,
            EntityType = "User",
            PerformedBy = user.Id,
            PerformedByName = user.FullName,
            Details = $"User {user.FullName} accessed the system from direct sign-in"
        });

        return new AuthResponseDto
        {
            Token = GenerateJwtToken(user),
            User = UserFactory.ToDto(user)
        };
    }

    public async Task<AuthResponseDto> LoginAsync(LoginDto dto)
    {
        var user = await _users.Find(u => u.Email == dto.Email).FirstOrDefaultAsync()
            ?? throw new InvalidOperationException("Invalid email or password");

        if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            throw new InvalidOperationException("Invalid email or password");

        if (!user.IsActive)
            throw new InvalidOperationException("Account is deactivated");

        // Update last login
        var update = Builders<User>.Update.Set(u => u.LastLogin, DateTime.UtcNow);
        await _users.UpdateOneAsync(u => u.Id == user.Id, update);

        await _eventManager.NotifyAsync(new SystemEvent
        {
            Type = EventType.UserLoggedIn,
            EntityId = user.Id,
            EntityType = "User",
            PerformedBy = user.Id,
            PerformedByName = user.FullName,
            Details = $"User {user.FullName} logged in"
        });

        var token = GenerateJwtToken(user);

        return new AuthResponseDto
        {
            Token = token,
            User = UserFactory.ToDto(user)
        };
    }

    public async Task<UserDto> GetUserByIdAsync(string id)
    {
        var user = await _users.Find(u => u.Id == id).FirstOrDefaultAsync()
            ?? throw new KeyNotFoundException("User not found");
        return UserFactory.ToDto(user);
    }

    public async Task<List<UserDto>> GetAllUsersAsync()
    {
        var users = await _users.Find(_ => true).ToListAsync();
        return users.Select(UserFactory.ToDto).ToList();
    }

    public async Task<List<UserDto>> GetUsersByRoleAsync(string role)
    {
        var users = await _users.Find(u => u.Role == role).ToListAsync();
        return users.Select(UserFactory.ToDto).ToList();
    }

    public async Task<UserDto> UpdateUserAsync(string id, RegisterDto dto)
    {
        var update = Builders<User>.Update
            .Set(u => u.FullName, dto.FullName)
            .Set(u => u.Role, dto.Role)
            .Set(u => u.City, dto.City)
            .Set(u => u.AssignedWarehouseId, dto.AssignedWarehouseId);

        await _users.UpdateOneAsync(u => u.Id == id, update);
        return await GetUserByIdAsync(id);
    }

    public async Task ToggleUserStatusAsync(string id)
    {
        var user = await _users.Find(u => u.Id == id).FirstOrDefaultAsync()
            ?? throw new KeyNotFoundException("User not found");

        var update = Builders<User>.Update.Set(u => u.IsActive, !user.IsActive);
        await _users.UpdateOneAsync(u => u.Id == id, update);
    }

    private string GenerateJwtToken(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwtSettings.Secret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var token = new JwtSecurityToken(
            issuer: _jwtSettings.Issuer,
            audience: _jwtSettings.Audience,
            claims: claims,
            expires: DateTime.UtcNow.AddHours(_jwtSettings.ExpirationInHours),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private async Task EnsureDemoDataAsync()
    {
        var warehouseSeeds = new[]
        {
            new DemoWarehouseSeed("North Hub", "Hyderabad", "Kompally Industrial Corridor, Hyderabad", 2400),
            new DemoWarehouseSeed("Metro Fulfillment Center", "Bengaluru", "Peenya Logistics Park, Bengaluru", 1800),
            new DemoWarehouseSeed("Coastal Dispatch Yard", "Chennai", "Madhavaram Outer Ring Road, Chennai", 1600),
            new DemoWarehouseSeed("Western Storage Hub", "Mumbai", "Bhiwandi Warehouse District, Mumbai", 2600),
            new DemoWarehouseSeed("Eastern Consolidation Hub", "Kolkata", "Dankuni Freight Zone, Kolkata", 1700)
        };

        foreach (var seed in warehouseSeeds)
        {
            var existingWarehouse = await _warehouses.Find(w => w.Name == seed.Name && w.City == seed.City).FirstOrDefaultAsync();
            if (existingWarehouse == null)
            {
                await _warehouses.InsertOneAsync(new Warehouse
                {
                    Name = seed.Name,
                    City = seed.City,
                    Address = seed.Address,
                    Capacity = seed.Capacity,
                    CurrentOccupancy = 0,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }
        }

        var warehouses = await _warehouses.Find(w => w.IsActive).ToListAsync();
        var warehouseIdsByName = warehouses.ToDictionary(w => w.Name, w => w.Id);

        var userSeeds = new[]
        {
            new DemoUserSeed("Arjun Mehta", "arjun.mehta@warehouse.demo", UserRoles.OperationsHead, null, null),
            new DemoUserSeed("Kavya Reddy", "kavya.reddy@warehouse.demo", UserRoles.WarehouseManager, "North Hub", "Hyderabad"),
            new DemoUserSeed("Rahul Varma", "rahul.varma@warehouse.demo", UserRoles.GroundStaff, "North Hub", "Hyderabad"),
            new DemoUserSeed("Sana Ahmed", "sana.ahmed@warehouse.demo", UserRoles.AuditAccounts, "North Hub", "Hyderabad"),
            new DemoUserSeed("Nikhil Rao", "nikhil.rao@warehouse.demo", UserRoles.WarehouseManager, "Metro Fulfillment Center", "Bengaluru"),
            new DemoUserSeed("Pooja Nair", "pooja.nair@warehouse.demo", UserRoles.GroundStaff, "Metro Fulfillment Center", "Bengaluru"),
            new DemoUserSeed("Ritesh Kulkarni", "ritesh.kulkarni@warehouse.demo", UserRoles.AuditAccounts, "Metro Fulfillment Center", "Bengaluru"),
            new DemoUserSeed("Deepa Krishnan", "deepa.krishnan@warehouse.demo", UserRoles.WarehouseManager, "Coastal Dispatch Yard", "Chennai"),
            new DemoUserSeed("Manoj Iyer", "manoj.iyer@warehouse.demo", UserRoles.GroundStaff, "Coastal Dispatch Yard", "Chennai"),
            new DemoUserSeed("Farah Siddiqui", "farah.siddiqui@warehouse.demo", UserRoles.AuditAccounts, "Coastal Dispatch Yard", "Chennai"),
            new DemoUserSeed("Siddharth Shah", "siddharth.shah@warehouse.demo", UserRoles.WarehouseManager, "Western Storage Hub", "Mumbai"),
            new DemoUserSeed("Ananya Desai", "ananya.desai@warehouse.demo", UserRoles.GroundStaff, "Western Storage Hub", "Mumbai"),
            new DemoUserSeed("Vikram Joshi", "vikram.joshi@warehouse.demo", UserRoles.AuditAccounts, "Western Storage Hub", "Mumbai"),
            new DemoUserSeed("Ishita Sen", "ishita.sen@warehouse.demo", UserRoles.WarehouseManager, "Eastern Consolidation Hub", "Kolkata"),
            new DemoUserSeed("Rohan Ghosh", "rohan.ghosh@warehouse.demo", UserRoles.GroundStaff, "Eastern Consolidation Hub", "Kolkata"),
            new DemoUserSeed("Neha Banerjee", "neha.banerjee@warehouse.demo", UserRoles.AuditAccounts, "Eastern Consolidation Hub", "Kolkata")
        };

        var defaultPasswordHash = BCrypt.Net.BCrypt.HashPassword("demo-access");

        foreach (var seed in userSeeds)
        {
            warehouseIdsByName.TryGetValue(seed.WarehouseName ?? string.Empty, out var warehouseId);
            var update = Builders<User>.Update
                .Set(u => u.FullName, seed.FullName)
                .Set(u => u.Role, seed.Role)
                .Set(u => u.City, seed.City)
                .Set(u => u.AssignedWarehouseId, warehouseId)
                .Set(u => u.IsActive, true)
                .SetOnInsert(u => u.Email, seed.Email)
                .SetOnInsert(u => u.PasswordHash, defaultPasswordHash)
                .SetOnInsert(u => u.CreatedAt, DateTime.UtcNow);

            await _users.UpdateOneAsync(
                u => u.Email == seed.Email,
                update,
                new UpdateOptions { IsUpsert = true });
        }

        var managers = await _users.Find(u => u.Role == UserRoles.WarehouseManager && u.AssignedWarehouseId != null).ToListAsync();
        var managerIdsByWarehouse = managers.ToDictionary(u => u.AssignedWarehouseId!, u => u.Id);

        foreach (var warehouse in warehouses)
        {
            if (managerIdsByWarehouse.TryGetValue(warehouse.Id, out var managerId))
            {
                var update = Builders<Warehouse>.Update.Set(w => w.ManagerId, managerId);
                await _warehouses.UpdateOneAsync(w => w.Id == warehouse.Id, update);
            }
        }
    }

    private sealed record DemoWarehouseSeed(string Name, string City, string Address, int Capacity);
    private sealed record DemoUserSeed(string FullName, string Email, string Role, string? WarehouseName, string? City);
}
