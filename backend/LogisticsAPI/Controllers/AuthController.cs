using LogisticsAPI.Models;
using LogisticsAPI.Models.DTOs;
using LogisticsAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LogisticsAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AuthService _authService;

    public AuthController(AuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    [Authorize(Roles = UserRoles.OperationsHead)]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        try
        {
            var result = await _authService.RegisterAsync(dto);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("register-first")]
    [AllowAnonymous]
    public async Task<IActionResult> RegisterFirst([FromBody] RegisterDto dto)
    {
        // Allow first user registration without auth (bootstrap)
        var users = await _authService.GetAllUsersAsync();
        if (users.Count > 0)
            return BadRequest(new { message = "First user already registered. Use /api/auth/register with admin auth." });

        dto.Role = UserRoles.OperationsHead;
        try
        {
            var result = await _authService.RegisterAsync(dto);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        try
        {
            var result = await _authService.LoginAsync(dto);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("demo-access")]
    [AllowAnonymous]
    public async Task<IActionResult> GetDemoAccess()
    {
        var result = await _authService.GetDemoAccessAsync();
        return Ok(result);
    }

    [HttpPost("direct-login")]
    [AllowAnonymous]
    public async Task<IActionResult> DirectLogin([FromBody] DemoLoginDto dto)
    {
        try
        {
            var result = await _authService.DemoLoginAsync(dto);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> GetCurrentUser()
    {
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (userId == null) return Unauthorized();

        var user = await _authService.GetUserByIdAsync(userId);
        return Ok(user);
    }

    [HttpGet("users")]
    [Authorize(Roles = $"{UserRoles.OperationsHead},{UserRoles.WarehouseManager}")]
    public async Task<IActionResult> GetAllUsers()
    {
        var users = await _authService.GetAllUsersAsync();
        return Ok(users);
    }

    [HttpGet("users/role/{role}")]
    [Authorize(Roles = $"{UserRoles.OperationsHead},{UserRoles.WarehouseManager}")]
    public async Task<IActionResult> GetUsersByRole(string role)
    {
        var users = await _authService.GetUsersByRoleAsync(role);
        return Ok(users);
    }

    [HttpPut("users/{id}")]
    [Authorize(Roles = UserRoles.OperationsHead)]
    public async Task<IActionResult> UpdateUser(string id, [FromBody] RegisterDto dto)
    {
        try
        {
            var user = await _authService.UpdateUserAsync(id, dto);
            return Ok(user);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }

    [HttpPatch("users/{id}/toggle")]
    [Authorize(Roles = UserRoles.OperationsHead)]
    public async Task<IActionResult> ToggleUserStatus(string id)
    {
        try
        {
            await _authService.ToggleUserStatusAsync(id);
            return Ok(new { message = "User status toggled" });
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }
}
