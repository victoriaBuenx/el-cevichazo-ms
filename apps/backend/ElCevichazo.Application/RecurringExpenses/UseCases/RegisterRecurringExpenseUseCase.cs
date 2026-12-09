using ElCevichazo.Application.RecurringExpenses.DTOs;
using ElCevichazo.Application.RecurringExpenses.Interfaces;
using ElCevichazo.Application.Services.Interfaces;
using ElCevichazo.Application.Suppliers.Interfaces;
using ElCevichazo.Domain.Entities;

namespace ElCevichazo.Application.RecurringExpenses.UseCases;

public class RegisterRecurringExpenseUseCase
{
    private readonly IRecurringExpensesRepository _repository;
    private readonly ISuppliersRepository _suppliersRepository;
    private readonly IServicesRepository _servicesRepository;

    public RegisterRecurringExpenseUseCase(
        IRecurringExpensesRepository repository,
        ISuppliersRepository suppliersRepository,
        IServicesRepository servicesRepository)
    {
        _repository = repository;
        _suppliersRepository = suppliersRepository;
        _servicesRepository = servicesRepository;
    }

    public async Task<RecurringExpenseResponse> ExecuteAsync(RegisterRecurringExpenseRequest request)
    {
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

        var now = DateTime.UtcNow;
        var entity = new RecurringExpense
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim(),
            EstimatedAmount = request.EstimatedAmount,
            PaymentFrequency = request.PaymentFrequency,
            StartDate = request.StartDate,
            NextDueDate = request.NextDueDate,
            SupplierId = request.SupplierId,
            ServiceId = request.ServiceId,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now
        };

        await _repository.AddAsync(entity);

        var created = await _repository.GetByIdAsync(entity.Id) ?? entity;
        return RecurringExpenseHelpers.MapToResponse(created);
    }
}
