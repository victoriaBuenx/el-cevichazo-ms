using ElCevichazo.Application.RecurringExpenses.Interfaces;
using ElCevichazo.Domain.Entities;
using ElCevichazo.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

namespace ElCevichazo.Infrastructure.Repositories;

public class RecurringExpensesRepository : IRecurringExpensesRepository
{
    private readonly AppDbContext _dbContext;

    public RecurringExpensesRepository(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<List<RecurringExpense>> GetAllAsync()
    {
        return await _dbContext.RecurringExpenses
            .AsNoTracking()
            .Include(r => r.Supplier)
            .Include(r => r.Service)
            .OrderBy(r => r.CreatedAt)
            .ToListAsync();
    }

    public async Task<RecurringExpense?> GetByIdAsync(Guid id)
    {
        return await _dbContext.RecurringExpenses
            .Include(r => r.Supplier)
            .Include(r => r.Service)
            .FirstOrDefaultAsync(r => r.Id == id);
    }

    public async Task AddAsync(RecurringExpense recurringExpense)
    {
        await _dbContext.RecurringExpenses.AddAsync(recurringExpense);
        await _dbContext.SaveChangesAsync();
    }

    public async Task UpdateAsync(RecurringExpense recurringExpense)
    {
        _dbContext.RecurringExpenses.Update(recurringExpense);
        await _dbContext.SaveChangesAsync();
    }
}
