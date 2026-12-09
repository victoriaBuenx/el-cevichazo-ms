using ElCevichazo.Domain.Entities;

namespace ElCevichazo.Application.RecurringExpenses.Interfaces;

public interface IRecurringExpensesRepository
{
    Task<List<RecurringExpense>> GetAllAsync();
    Task<RecurringExpense?> GetByIdAsync(Guid id);
    Task AddAsync(RecurringExpense recurringExpense);
    Task UpdateAsync(RecurringExpense recurringExpense);
}
