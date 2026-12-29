using ElCevichazo.Application.Dashboard.DTOs;
using ElCevichazo.Application.Dashboard.Interfaces;
using ElCevichazo.Domain.Enums;
using ElCevichazo.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

namespace ElCevichazo.Infrastructure.Repositories;

public class DashboardRepository : IDashboardRepository
{
    private readonly AppDbContext _dbContext;

    public DashboardRepository(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<CurrentMonthTicketMetricsRecord> GetCurrentMonthTicketMetricsAsync(
        DateOnly monthStart,
        DateOnly monthEnd)
    {
        var startUtc = ToUtcStartOfDay(monthStart);
        var endExclusiveUtc = ToUtcStartOfDay(monthEnd.AddDays(1));

        var metrics = await _dbContext.ExpenseTickets
            .AsNoTracking()
            .Where(t => t.ExpenseDate >= startUtc && t.ExpenseDate < endExclusiveUtc)
            .GroupBy(_ => 1)
            .Select(g => new CurrentMonthTicketMetricsRecord
            {
                TotalAmount = g.Sum(t => t.Amount),
                PaidAmount = g.Sum(t => t.PaymentStatus == PaymentStatus.Paid ? t.Amount : 0m),
                PendingAmount = g.Sum(t => t.PaymentStatus == PaymentStatus.Pending ? t.Amount : 0m),
                RegisteredTicketsCount = g.Count()
            })
            .FirstOrDefaultAsync();

        return metrics ?? new CurrentMonthTicketMetricsRecord();
    }

    public async Task<List<DashboardTrendTicketRecord>> GetTicketsForTrendRangeAsync(
        DateOnly startDate,
        DateOnly endDate)
    {
        var startUtc = ToUtcStartOfDay(startDate);
        var endExclusiveUtc = ToUtcStartOfDay(endDate.AddDays(1));

        return await _dbContext.ExpenseTickets
            .AsNoTracking()
            .Where(t => t.ExpenseDate >= startUtc && t.ExpenseDate < endExclusiveUtc)
            .OrderBy(t => t.ExpenseDate)
            .Select(t => new DashboardTrendTicketRecord
            {
                ExpenseDate = t.ExpenseDate,
                Amount = t.Amount,
                PaymentStatus = t.PaymentStatus
            })
            .ToListAsync();
    }

    public async Task<List<DashboardPendingTicketRecord>> GetPendingPaymentTicketsAsync()
    {
        return await _dbContext.ExpenseTickets
            .AsNoTracking()
            .Where(t => t.PaymentStatus == PaymentStatus.Pending)
            .OrderBy(t => t.ExpenseDate)
            .Select(t => new DashboardPendingTicketRecord
            {
                TicketId = t.Id,
                Description = t.Description,
                Amount = t.Amount,
                ExpenseDate = t.ExpenseDate,
                PaymentMethod = t.PaymentMethod,
                SupplierId = t.SupplierId,
                SupplierName = t.Supplier.Name
            })
            .ToListAsync();
    }

    public async Task<List<DashboardScheduledServiceRecord>> GetActiveScheduledServicesAsync()
    {
        return await _dbContext.Services
            .AsNoTracking()
            .Where(s => s.IsActive && s.NextDueDate != null)
            .OrderBy(s => s.NextDueDate)
            .Select(s => new DashboardScheduledServiceRecord
            {
                ServiceId = s.Id,
                Name = s.Name,
                SupplierId = s.SupplierId,
                SupplierName = s.Supplier != null ? s.Supplier.Name : null,
                Amount = s.Amount,
                PaymentFrequency = s.PaymentFrequency,
                NextDueDate = s.NextDueDate!.Value,
                ReminderEnabled = s.ReminderEnabled,
                ReminderDaysBefore = s.ReminderDaysBefore
            })
            .ToListAsync();
    }

    public async Task<List<DashboardScheduledRecurringExpenseRecord>> GetUpcomingActiveRecurringExpensesAsync(
        DateOnly maxDueDate)
    {
        return await _dbContext.RecurringExpenses
            .AsNoTracking()
            .Where(r => r.IsActive && r.NextDueDate <= maxDueDate)
            .OrderBy(r => r.NextDueDate)
            .Select(r => new DashboardScheduledRecurringExpenseRecord
            {
                RecurringExpenseId = r.Id,
                Name = r.Name,
                EstimatedAmount = r.EstimatedAmount,
                PaymentFrequency = r.PaymentFrequency,
                NextDueDate = r.NextDueDate,
                SupplierId = r.SupplierId,
                SupplierName = r.Supplier != null ? r.Supplier.Name : null,
                ServiceId = r.ServiceId,
                ServiceName = r.Service != null ? r.Service.Name : null
            })
            .ToListAsync();
    }

    private static DateTime ToUtcStartOfDay(DateOnly date)
    {
        return date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
    }
}
