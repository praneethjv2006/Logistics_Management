using LogisticsAPI.Models;
using LogisticsAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LogisticsAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = $"{UserRoles.OperationsHead},{UserRoles.AuditAccounts}")]
public class AuditLogController : ControllerBase
{
    private readonly AuditLogService _auditLogService;

    public AuditLogController(AuditLogService auditLogService)
    {
        _auditLogService = auditLogService;
    }

    [HttpGet]
    public async Task<IActionResult> GetLogs(
        [FromQuery] string? entityType,
        [FromQuery] string? entityId,
        [FromQuery] string? performedBy,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] int limit = 100)
    {
        var logs = await _auditLogService.GetLogsAsync(entityType, entityId, performedBy, from, to, limit);
        return Ok(logs);
    }

    [HttpGet("count")]
    public async Task<IActionResult> GetCount([FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var count = await _auditLogService.GetCountAsync(from, to);
        return Ok(new { count });
    }
}
