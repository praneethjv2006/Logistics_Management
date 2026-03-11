using LogisticsAPI.Models;
using LogisticsAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LogisticsAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly DashboardService _dashboardService;

    public DashboardController(DashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats([FromQuery] string? warehouseId)
    {
        var stats = await _dashboardService.GetStatsAsync(warehouseId);
        return Ok(stats);
    }

    [HttpGet("monthly-report")]
    public async Task<IActionResult> GetMonthlyReport([FromQuery] int months = 6, [FromQuery] string? warehouseId = null)
    {
        var report = await _dashboardService.GetMonthlyReportAsync(months, warehouseId);
        return Ok(report);
    }
}
