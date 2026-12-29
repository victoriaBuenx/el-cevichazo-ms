using ElCevichazo.Application.ExpenseAnalytics.DTOs;
using ElCevichazo.Application.ExpenseAnalytics.Interfaces;
using ElCevichazo.Domain.Entities;
using ElCevichazo.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

namespace ElCevichazo.Infrastructure.Repositories;

public class ExpenseAnalyticsRepository : IExpenseAnalyticsRepository
{
    private readonly AppDbContext _dbContext;

    public ExpenseAnalyticsRepository(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<bool> AnyRegisteredTicketsAsync()
    {
        return await _dbContext.ExpenseTickets
            .AsNoTracking()
            .AnyAsync();
    }

    public async Task<List<ExpenseTicket>> GetFilteredTicketsAsync(ExpenseTicketAnalyticsFilter filter)
    {
        var query = ApplyBaseCriteria(_dbContext.ExpenseTickets.AsNoTracking(), filter);

        if (filter.StartDate.HasValue)
        {
            var startUtc = ToUtcStartOfDay(filter.StartDate.Value);
            query = query.Where(t => t.ExpenseDate >= startUtc);
        }

        if (filter.EndDate.HasValue)
        {
            var endExclusiveUtc = ToUtcStartOfDay(filter.EndDate.Value.AddDays(1));
            query = query.Where(t => t.ExpenseDate < endExclusiveUtc);
        }

        return await query
            .OrderByDescending(t => t.ExpenseDate)
            .Select(t => new ExpenseTicket
            {
                Id = t.Id,
                ExpenseDate = t.ExpenseDate,
                Amount = t.Amount,
                PaymentMethod = t.PaymentMethod,
                PaymentStatus = t.PaymentStatus,
                SupplierId = t.SupplierId,
                Supplier = new Supplier
                {
                    Id = t.SupplierId,
                    Name = t.Supplier.Name
                }
            })
            .ToListAsync();
    }

    public async Task<List<ExpenseMonthAggregate>> GetAvailableMonthsAsync(
        ExpenseTicketAnalyticsFilter baseFilterWithoutDates)
    {
        var query = ApplyBaseCriteria(_dbContext.ExpenseTickets.AsNoTracking(), baseFilterWithoutDates);

        var rows = await query
            .Select(t => new
            {
                t.ExpenseDate,
                t.Amount
            })
            .ToListAsync();

        return rows
            .Select(r =>
            {
                var utcDate = r.ExpenseDate.Kind == DateTimeKind.Local
                    ? r.ExpenseDate.ToUniversalTime()
                    : r.ExpenseDate;
                return new
                {
                    utcDate.Year,
                    utcDate.Month,
                    r.Amount
                };
            })
            .GroupBy(x => new { x.Year, x.Month })
            .Select(g => new ExpenseMonthAggregate
            {
                Year = g.Key.Year,
                Month = g.Key.Month,
                Count = g.Count(),
                TotalAmount = g.Sum(x => x.Amount)
            })
            .OrderByDescending(m => m.Year)
            .ThenByDescending(m => m.Month)
            .ToList();
    }

    private static IQueryable<ExpenseTicket> ApplyBaseCriteria(
        IQueryable<ExpenseTicket> query,
        ExpenseTicketAnalyticsFilter filter)
    {
        if (filter.SupplierId.HasValue)
        {
            var supplierId = filter.SupplierId.Value;
            query = query.Where(t => t.SupplierId == supplierId);
        }

        if (filter.PaymentMethod.HasValue)
        {
            var method = filter.PaymentMethod.Value;
            query = query.Where(t => t.PaymentMethod == method);
        }

        if (filter.PaymentStatus.HasValue)
        {
            var status = filter.PaymentStatus.Value;
            query = query.Where(t => t.PaymentStatus == status);
        }

        return query;
    }

    private static DateTime ToUtcStartOfDay(DateOnly date)
    {
        return date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
    }
}
