using ElCevichazo.Application.ExpenseHistory.DTOs;
using ElCevichazo.Application.ExpenseHistory.Exceptions;
using ElCevichazo.Application.ExpenseHistory.UseCases;
using Microsoft.AspNetCore.Mvc;

namespace ElCevichazo.Api.Controllers;

[ApiController]
[Route("api/expense-history")]
public class ExpenseHistoryController : ControllerBase
{
    private readonly GetExpenseHistoryUseCase _getExpenseHistoryUseCase;

    public ExpenseHistoryController(GetExpenseHistoryUseCase getExpenseHistoryUseCase)
    {
        _getExpenseHistoryUseCase = getExpenseHistoryUseCase;
    }

    [HttpGet]
    public async Task<IActionResult> GetHistory([FromQuery] ExpenseHistoryFilterRequest filter)
    {
        try
        {
            var result = await _getExpenseHistoryUseCase.ExecuteAsync(filter);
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
