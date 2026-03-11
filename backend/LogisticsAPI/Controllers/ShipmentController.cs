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
public class ShipmentController : ControllerBase
{
    private readonly ShipmentService _shipmentService;

    public ShipmentController(ShipmentService shipmentService)
    {
        _shipmentService = shipmentService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? status,
        [FromQuery] string? type,
        [FromQuery] string? warehouseId)
    {
        var shipments = await _shipmentService.GetAllAsync(status, type, warehouseId);
        return Ok(shipments);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        try
        {
            var shipment = await _shipmentService.GetByIdAsync(id);
            return Ok(shipment);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }

    [HttpGet("track/{trackingId}")]
    [AllowAnonymous]
    public async Task<IActionResult> TrackByTrackingId(string trackingId)
    {
        var shipment = await _shipmentService.GetByTrackingIdAsync(trackingId);
        if (shipment == null) return NotFound(new { message = "Shipment not found" });
        return Ok(shipment);
    }

    [HttpPost]
    [Authorize(Roles = $"{UserRoles.OperationsHead},{UserRoles.WarehouseManager}")]
    public async Task<IActionResult> Create([FromBody] CreateShipmentDto dto)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)!.Value;
        var userName = User.FindFirst(ClaimTypes.Name)!.Value;
        var shipment = await _shipmentService.CreateAsync(dto, userId, userName);
        return CreatedAtAction(nameof(GetById), new { id = shipment.Id }, shipment);
    }

    [HttpPatch("{id}/status")]
    [Authorize(Roles = $"{UserRoles.OperationsHead},{UserRoles.WarehouseManager},{UserRoles.GroundStaff}")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateShipmentStatusDto dto)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)!.Value;
        var userName = User.FindFirst(ClaimTypes.Name)!.Value;
        try
        {
            var shipment = await _shipmentService.UpdateStatusAsync(id, dto, userId, userName);
            return Ok(shipment);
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

    [HttpPatch("{id}/assign")]
    [Authorize(Roles = $"{UserRoles.OperationsHead},{UserRoles.WarehouseManager}")]
    public async Task<IActionResult> AssignShipment(string id, [FromBody] AssignShipmentRequest request)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)!.Value;
        var userName = User.FindFirst(ClaimTypes.Name)!.Value;
        try
        {
            var shipment = await _shipmentService.AssignShipmentAsync(id, request.AssignedTo, userId, userName);
            return Ok(shipment);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }
}

public class AssignShipmentRequest
{
    public string AssignedTo { get; set; } = null!;
}
