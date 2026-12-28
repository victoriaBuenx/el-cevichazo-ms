using ElCevichazo.Application.ExpenseHistory.DTOs;
using ElCevichazo.Domain.Entities;

namespace ElCevichazo.Application.ExpenseHistory.Interfaces;

public interface IExpenseHistoryRepository
{
    Task<List<ExpenseTicket>> GetTicketsAsync(ExpenseHistoryFilterRequest filter);
    Task<List<Service>> GetServicesAsync(ExpenseHistoryFilterRequest filter);
    Task<List<RecurringExpense>> GetRecurringExpensesAsync(ExpenseHistoryFilterRequest filter);
}
