using ElCevichazo.Application.Dashboard.DTOs;
using ElCevichazo.Application.Dashboard.UseCases;
using Microsoft.AspNetCore.Mvc;

namespace ElCevichazo.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
public class DashboardController : ControllerBase
{
    private readonly GetDashboardSummaryUseCase _getDashboardSummaryUseCase;

    public DashboardController(GetDashboardSummaryUseCase getDashboardSummaryUseCase)
    {
        _getDashboardSummaryUseCase = getDashboardSummaryUseCase;
    }

    [HttpGet]
    public async Task<IActionResult> GetDashboard([FromQuery] DashboardQueryRequest query)
    {
        return await ExecuteSummaryQueryAsync(query);
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetDashboardSummary([FromQuery] DashboardQueryRequest query)
    {
        return await ExecuteSummaryQueryAsync(query);
    }

    private async Task<IActionResult> ExecuteSummaryQueryAsync(DashboardQueryRequest query)
    {
        try
        {
            var summary = await _getDashboardSummaryUseCase.ExecuteAsync(query);
            return Ok(summary);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }
}
