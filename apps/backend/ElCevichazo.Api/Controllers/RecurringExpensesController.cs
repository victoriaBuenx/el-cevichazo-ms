using System.ComponentModel.DataAnnotations;
using ElCevichazo.Application.RecurringExpenses.DTOs;
using ElCevichazo.Application.RecurringExpenses.UseCases;
using Microsoft.AspNetCore.Mvc;

namespace ElCevichazo.Api.Controllers;

[ApiController]
[Route("api/recurring-expenses")]
public class RecurringExpensesController : ControllerBase
{
    private readonly GetRecurringExpensesUseCase _getAllUseCase;
    private readonly RegisterRecurringExpenseUseCase _registerUseCase;
    private readonly UpdateRecurringExpenseUseCase _updateUseCase;
    private readonly UpdateRecurringExpenseStatusUseCase _changeStatusUseCase;

    public RecurringExpensesController(
        GetRecurringExpensesUseCase getAllUseCase,
        RegisterRecurringExpenseUseCase registerUseCase,
        UpdateRecurringExpenseUseCase updateUseCase,
        UpdateRecurringExpenseStatusUseCase changeStatusUseCase)
    {
        _getAllUseCase = getAllUseCase;
        _registerUseCase = registerUseCase;
        _updateUseCase = updateUseCase;
        _changeStatusUseCase = changeStatusUseCase;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var items = await _getAllUseCase.ExecuteAsync();
        return Ok(items);
    }

    [HttpPost]
    public async Task<IActionResult> Create(RegisterRecurringExpenseRequest request)
    {
        try
        {
            var result = await _registerUseCase.ExecuteAsync(request);
            return StatusCode(StatusCodes.Status201Created, result);
        }
        catch (ValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, UpdateRecurringExpenseRequest request)
    {
        try
        {
            var result = await _updateUseCase.ExecuteAsync(id, request);
            if (result is null)
                return NotFound(new { message = "El gasto recurrente no existe." });

            return Ok(result);
        }
        catch (ValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> ChangeStatus(Guid id, UpdateRecurringExpenseStatusRequest request)
    {
        var result = await _changeStatusUseCase.ExecuteAsync(id, request);
        if (result is null)
            return NotFound(new { message = "El gasto recurrente no existe." });

        return Ok(result);
    }
}
