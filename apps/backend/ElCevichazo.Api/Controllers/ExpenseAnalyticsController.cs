using ElCevichazo.Application.ExpenseAnalytics.DTOs;
using ElCevichazo.Application.ExpenseAnalytics.UseCases;
using ElCevichazo.Application.ExpenseHistory.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace ElCevichazo.Api.Controllers;

[ApiController]
[Route("api/expense-analytics")]
public class ExpenseAnalyticsController : ControllerBase
{
    private readonly GetExpenseSummaryUseCase _getExpenseSummaryUseCase;

    public ExpenseAnalyticsController(GetExpenseSummaryUseCase getExpenseSummaryUseCase)
    {
        _getExpenseSummaryUseCase = getExpenseSummaryUseCase;
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary([FromQuery] ExpenseSummaryFilterRequest filter)
    {
        try
        {
            var result = await _getExpenseSummaryUseCase.ExecuteAsync(filter);
            return Ok(result);
        }
        catch (InvalidDateRangeException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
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
