using ElCevichazo.Application.RecurringExpenses.DTOs;
using ElCevichazo.Application.RecurringExpenses.Interfaces;

namespace ElCevichazo.Application.RecurringExpenses.UseCases;

public class UpdateRecurringExpenseStatusUseCase
{
    private readonly IRecurringExpensesRepository _repository;

    public UpdateRecurringExpenseStatusUseCase(IRecurringExpensesRepository repository)
    {
        _repository = repository;
    }

    public async Task<RecurringExpenseResponse?> ExecuteAsync(Guid id, UpdateRecurringExpenseStatusRequest request)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return null;

        existing.IsActive = request.IsActive;
        existing.UpdatedAt = DateTime.UtcNow;

        await _repository.UpdateAsync(existing);

        return RecurringExpenseHelpers.MapToResponse(existing);
    }
}
