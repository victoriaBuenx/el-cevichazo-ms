using ElCevichazo.Application.RecurringExpenses.DTOs;
using ElCevichazo.Application.RecurringExpenses.Interfaces;

namespace ElCevichazo.Application.RecurringExpenses.UseCases;

public class GetRecurringExpensesUseCase
{
    private readonly IRecurringExpensesRepository _repository;

    public GetRecurringExpensesUseCase(IRecurringExpensesRepository repository)
    {
        _repository = repository;
    }

    public async Task<List<RecurringExpenseResponse>> ExecuteAsync()
    {
        var items = await _repository.GetAllAsync();
        return items.Select(RecurringExpenseHelpers.MapToResponse).ToList();
    }
}
