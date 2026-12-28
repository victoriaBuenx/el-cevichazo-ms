using ElCevichazo.Application.ExpenseHistory.DTOs;
using ElCevichazo.Application.ExpenseHistory.Interfaces;
using ElCevichazo.Domain.Entities;
using ElCevichazo.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

namespace ElCevichazo.Infrastructure.Repositories;

public class ExpenseHistoryRepository : IExpenseHistoryRepository
{
    private readonly AppDbContext _dbContext;

    public ExpenseHistoryRepository(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<List<ExpenseTicket>> GetTicketsAsync(ExpenseHistoryFilterRequest filter)
    {
        // Los tickets siempre tienen proveedor, por lo que "sin proveedor" no aplica.
        if (filter.WithoutSupplier)
        {
            return new List<ExpenseTicket>();
        }

        var query = _dbContext.ExpenseTickets
            .AsNoTracking()
            .Include(t => t.Supplier)
            .Include(t => t.RegisteredByUser)
            .AsQueryable();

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

        if (filter.SupplierId.HasValue)
        {
            var supplierId = filter.SupplierId.Value;
            query = query.Where(t => t.SupplierId == supplierId);
        }

        if (filter.Search is not null)
        {
            var pattern = ToLikePattern(filter.Search);
            query = query.Where(t =>
                EF.Functions.ILike(t.Description, pattern) ||
                EF.Functions.ILike(t.Supplier.Name, pattern) ||
                EF.Functions.ILike(t.Id.ToString(), pattern) ||
                (t.Notes != null && EF.Functions.ILike(t.Notes, pattern)));
        }

        return await query
            .OrderByDescending(t => t.ExpenseDate)
            .ToListAsync();
    }

    public async Task<List<Service>> GetServicesAsync(ExpenseHistoryFilterRequest filter)
    {
        var query = _dbContext.Services
            .AsNoTracking()
            .Include(s => s.Supplier)
            .AsQueryable();

        // Fecha de referencia: NextDueDate o, si no existe, CreatedAt.
        if (filter.StartDate.HasValue)
        {
            var start = filter.StartDate.Value;
            var startUtc = ToUtcStartOfDay(start);
            query = query.Where(s =>
                (s.NextDueDate != null && s.NextDueDate >= start) ||
                (s.NextDueDate == null && s.CreatedAt >= startUtc));
        }

        if (filter.EndDate.HasValue)
        {
            var end = filter.EndDate.Value;
            var endExclusiveUtc = ToUtcStartOfDay(end.AddDays(1));
            query = query.Where(s =>
                (s.NextDueDate != null && s.NextDueDate <= end) ||
                (s.NextDueDate == null && s.CreatedAt < endExclusiveUtc));
        }

        if (filter.WithoutSupplier)
        {
            query = query.Where(s => s.SupplierId == null);
        }
        else if (filter.SupplierId.HasValue)
        {
            var supplierId = filter.SupplierId.Value;
            query = query.Where(s => s.SupplierId == supplierId);
        }

        if (filter.Search is not null)
        {
            var pattern = ToLikePattern(filter.Search);
            query = query.Where(s =>
                EF.Functions.ILike(s.Name, pattern) ||
                (s.Supplier != null && EF.Functions.ILike(s.Supplier.Name, pattern)) ||
                (s.Description != null && EF.Functions.ILike(s.Description, pattern)));
        }

        return await query
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<RecurringExpense>> GetRecurringExpensesAsync(ExpenseHistoryFilterRequest filter)
    {
        var query = _dbContext.RecurringExpenses
            .AsNoTracking()
            .Include(r => r.Supplier)
            .Include(r => r.Service)
            .AsQueryable();

        // Fecha de referencia: StartDate.
        if (filter.StartDate.HasValue)
        {
            var start = filter.StartDate.Value;
            query = query.Where(r => r.StartDate >= start);
        }

        if (filter.EndDate.HasValue)
        {
            var end = filter.EndDate.Value;
            query = query.Where(r => r.StartDate <= end);
        }

        if (filter.WithoutSupplier)
        {
            query = query.Where(r => r.SupplierId == null);
        }
        else if (filter.SupplierId.HasValue)
        {
            var supplierId = filter.SupplierId.Value;
            query = query.Where(r => r.SupplierId == supplierId);
        }

        if (filter.Search is not null)
        {
            var pattern = ToLikePattern(filter.Search);
            query = query.Where(r =>
                EF.Functions.ILike(r.Name, pattern) ||
                (r.Supplier != null && EF.Functions.ILike(r.Supplier.Name, pattern)) ||
                (r.Service != null && EF.Functions.ILike(r.Service.Name, pattern)));
        }

        return await query
            .OrderByDescending(r => r.StartDate)
            .ToListAsync();
    }

    private static DateTime ToUtcStartOfDay(DateOnly date)
    {
        return date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
    }

    private static string ToLikePattern(string search)
    {
        var escaped = search
            .Replace("\\", "\\\\")
            .Replace("%", "\\%")
            .Replace("_", "\\_");

        return $"%{escaped}%";
    }
}
