using System.ComponentModel.DataAnnotations;
using ElCevichazo.Application.RecurringExpenses.DTOs;
using ElCevichazo.Application.Services.Interfaces;
using ElCevichazo.Application.Suppliers.Interfaces;
using ElCevichazo.Domain.Entities;
using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.RecurringExpenses.UseCases;

internal static class RecurringExpenseHelpers
{
    public static async Task ValidateAsync(
        string name,
        decimal estimatedAmount,
        PaymentFrequency paymentFrequency,
        DateOnly startDate,
        DateOnly nextDueDate,
        Guid? supplierId,
        Guid? serviceId,
        ISuppliersRepository suppliersRepository,
        IServicesRepository servicesRepository)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ValidationException("El nombre del gasto recurrente es obligatorio.");

        if (name.Trim().Length > 150)
            throw new ValidationException("El nombre del gasto recurrente no puede exceder los 150 caracteres.");

        if (estimatedAmount < 0)
            throw new ValidationException("El importe estimado no puede ser negativo.");

        if (!Enum.IsDefined(typeof(PaymentFrequency), paymentFrequency))
            throw new ValidationException("La frecuencia de pago no es válida.");

        if (startDate == default)
            throw new ValidationException("La fecha de inicio es obligatoria.");

        if (nextDueDate == default)
            throw new ValidationException("La próxima fecha de vencimiento es obligatoria.");

        if (nextDueDate < startDate)
            throw new ValidationException("La próxima fecha de vencimiento no puede ser anterior a la fecha de inicio.");

        if (supplierId.HasValue)
        {
            var supplier = await suppliersRepository.GetByIdAsync(supplierId.Value);
            if (supplier is null)
                throw new ValidationException("El proveedor asociado no existe.");
            if (!supplier.IsActive)
                throw new ValidationException("El proveedor asociado no se encuentra activo.");
        }

        if (serviceId.HasValue)
        {
            var service = await servicesRepository.GetByIdAsync(serviceId.Value);
            if (service is null)
                throw new ValidationException("El servicio asociado no existe.");
            if (!service.IsActive)
                throw new ValidationException("El servicio asociado no se encuentra activo.");
        }
    }

    public static RecurringExpenseResponse MapToResponse(RecurringExpense entity) => new()
    {
        Id = entity.Id,
        Name = entity.Name,
        EstimatedAmount = entity.EstimatedAmount,
        PaymentFrequency = entity.PaymentFrequency,
        StartDate = entity.StartDate,
        NextDueDate = entity.NextDueDate,
        SupplierId = entity.SupplierId,
        SupplierName = entity.Supplier?.Name,
        ServiceId = entity.ServiceId,
        ServiceName = entity.Service?.Name,
        IsActive = entity.IsActive,
        CreatedAt = entity.CreatedAt,
        UpdatedAt = entity.UpdatedAt
    };
}
