using ElCevichazo.Application.ExpenseAnalytics.DTOs;

namespace ElCevichazo.Application.ExpenseAnalytics.Interfaces;

public interface IExpenseAnalyticsRepository
{
    Task<bool> AnyRegisteredTicketsAsync();
    Task<List<ExpenseTicketAnalyticsRow>> GetFilteredTicketsAsync(ExpenseTicketAnalyticsFilter filter);
    Task<List<ExpenseMonthAggregate>> GetAvailableMonthsAsync(ExpenseTicketAnalyticsFilter baseFilterWithoutDates);
}
