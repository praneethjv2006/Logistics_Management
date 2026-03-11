using LogisticsAPI.Models;
using LogisticsAPI.Models.DTOs;
using LogisticsAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace LogisticsAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class InventoryController : ControllerBase
{
    private readonly InventoryService _inventoryService;

    public InventoryController(InventoryService inventoryService)
    {
        _inventoryService = inventoryService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? warehouseId)
    {
        var items = await _inventoryService.GetAllAsync(warehouseId);
        return Ok(items);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        try
        {
            var item = await _inventoryService.GetByIdAsync(id);
            return Ok(item);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }

    [HttpGet("low-stock")]
    public async Task<IActionResult> GetLowStock([FromQuery] string? warehouseId)
    {
        var items = await _inventoryService.GetLowStockAsync(warehouseId);
        return Ok(items);
    }

    [HttpPost]
    [Authorize(Roles = $"{UserRoles.OperationsHead},{UserRoles.WarehouseManager}")]
    public async Task<IActionResult> Create([FromBody] CreateInventoryDto dto)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)!.Value;
        var userName = User.FindFirst(ClaimTypes.Name)!.Value;
        var item = await _inventoryService.CreateAsync(dto, userId, userName);
        return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = $"{UserRoles.OperationsHead},{UserRoles.WarehouseManager},{UserRoles.GroundStaff}")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateInventoryDto dto)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)!.Value;
        var userName = User.FindFirst(ClaimTypes.Name)!.Value;
        try
        {
            var item = await _inventoryService.UpdateAsync(id, dto, userId, userName);
            return Ok(item);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }

    [HttpPost("movement")]
    [Authorize(Roles = $"{UserRoles.OperationsHead},{UserRoles.WarehouseManager},{UserRoles.GroundStaff}")]
    public async Task<IActionResult> RecordMovement([FromBody] StockMovementDto dto)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)!.Value;
        var userName = User.FindFirst(ClaimTypes.Name)!.Value;
        try
        {
            var movement = await _inventoryService.RecordMovementAsync(dto, userId, userName);
            return Ok(movement);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }

    [HttpGet("movements")]
    public async Task<IActionResult> GetMovements(
        [FromQuery] string? warehouseId,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to)
    {
        var movements = await _inventoryService.GetMovementsAsync(warehouseId, from, to);
        return Ok(movements);
    }
}
