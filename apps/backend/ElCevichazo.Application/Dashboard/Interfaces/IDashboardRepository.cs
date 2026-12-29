using ElCevichazo.Application.Dashboard.DTOs;

namespace ElCevichazo.Application.Dashboard.Interfaces;

public interface IDashboardRepository
{
    Task<CurrentMonthTicketMetricsRecord> GetCurrentMonthTicketMetricsAsync(DateOnly monthStart, DateOnly monthEnd);
    Task<List<DashboardTrendTicketRecord>> GetTicketsForTrendRangeAsync(DateOnly startDate, DateOnly endDate);
    Task<List<DashboardPendingTicketRecord>> GetPendingPaymentTicketsAsync();
    Task<List<DashboardScheduledServiceRecord>> GetActiveScheduledServicesAsync();
    Task<List<DashboardScheduledRecurringExpenseRecord>> GetUpcomingActiveRecurringExpensesAsync(DateOnly maxDueDate);
}
