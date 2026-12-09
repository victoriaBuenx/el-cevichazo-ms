using ElCevichazo.Application.RecurringExpenses.DTOs;
using ElCevichazo.Application.RecurringExpenses.Interfaces;
using ElCevichazo.Application.Services.Interfaces;
using ElCevichazo.Application.Suppliers.Interfaces;

namespace ElCevichazo.Application.RecurringExpenses.UseCases;

public class UpdateRecurringExpenseUseCase
{
    private readonly IRecurringExpensesRepository _repository;
    private readonly ISuppliersRepository _suppliersRepository;
    private readonly IServicesRepository _servicesRepository;

    public UpdateRecurringExpenseUseCase(
        IRecurringExpensesRepository repository,
        ISuppliersRepository suppliersRepository,
        IServicesRepository servicesRepository)
    {
        _repository = repository;
        _suppliersRepository = suppliersRepository;
        _servicesRepository = servicesRepository;
    }

    public async Task<RecurringExpenseResponse?> ExecuteAsync(Guid id, UpdateRecurringExpenseRequest request)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return null;

        await RecurringExpenseHelpers.ValidateAsync(
            request.Name,
            request.EstimatedAmount,
            request.PaymentFrequency,
            request.StartDate,
            request.NextDueDate,
            request.SupplierId,
            request.ServiceId,
            _suppliersRepository,
            _servicesRepository);

        existing.Name = request.Name.Trim();
        existing.EstimatedAmount = request.EstimatedAmount;
        existing.PaymentFrequency = request.PaymentFrequency;
        existing.StartDate = request.StartDate;
        existing.NextDueDate = request.NextDueDate;
        existing.SupplierId = request.SupplierId;
        existing.ServiceId = request.ServiceId;
        existing.UpdatedAt = DateTime.UtcNow;

        await _repository.UpdateAsync(existing);

        var updated = await _repository.GetByIdAsync(existing.Id) ?? existing;
        return RecurringExpenseHelpers.MapToResponse(updated);
    }
}
