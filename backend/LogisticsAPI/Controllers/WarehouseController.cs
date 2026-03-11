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
public class WarehouseController : ControllerBase
{
    private readonly WarehouseService _warehouseService;

    public WarehouseController(WarehouseService warehouseService)
    {
        _warehouseService = warehouseService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var warehouses = await _warehouseService.GetAllAsync();
        return Ok(warehouses);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        try
        {
            var warehouse = await _warehouseService.GetByIdAsync(id);
            return Ok(warehouse);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }

    [HttpGet("city/{city}")]
    public async Task<IActionResult> GetByCity(string city)
    {
        var warehouses = await _warehouseService.GetByCityAsync(city);
        return Ok(warehouses);
    }

    [HttpPost]
    [Authorize(Roles = UserRoles.OperationsHead)]
    public async Task<IActionResult> Create([FromBody] CreateWarehouseDto dto)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)!.Value;
        var userName = User.FindFirst(ClaimTypes.Name)!.Value;
        var warehouse = await _warehouseService.CreateAsync(dto, userId, userName);
        return CreatedAtAction(nameof(GetById), new { id = warehouse.Id }, warehouse);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = $"{UserRoles.OperationsHead},{UserRoles.WarehouseManager}")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateWarehouseDto dto)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)!.Value;
        var userName = User.FindFirst(ClaimTypes.Name)!.Value;
        try
        {
            var warehouse = await _warehouseService.UpdateAsync(id, dto, userId, userName);
            return Ok(warehouse);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }
}
