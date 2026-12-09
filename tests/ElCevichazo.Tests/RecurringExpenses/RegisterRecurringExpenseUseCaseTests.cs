using System.ComponentModel.DataAnnotations;
using ElCevichazo.Application.RecurringExpenses.DTOs;
using ElCevichazo.Application.RecurringExpenses.Interfaces;
using ElCevichazo.Application.RecurringExpenses.UseCases;
using ElCevichazo.Application.Services.Interfaces;
using ElCevichazo.Application.Suppliers.Interfaces;
using ElCevichazo.Domain.Entities;
using ElCevichazo.Domain.Enums;
using Moq;
using Xunit;

namespace ElCevichazo.Tests.RecurringExpenses;

public class RegisterRecurringExpenseUseCaseTests
{
    private readonly Mock<IRecurringExpensesRepository> _repositoryMock = new();
    private readonly Mock<ISuppliersRepository> _suppliersRepositoryMock = new();
    private readonly Mock<IServicesRepository> _servicesRepositoryMock = new();

    private RegisterRecurringExpenseUseCase CreateUseCase() => new(
        _repositoryMock.Object,
        _suppliersRepositoryMock.Object,
        _servicesRepositoryMock.Object);

    [Fact]
    public async Task ExecuteAsync_ValidRequestWithoutRelations_ShouldRegisterAndReturnActive()
    {
        var request = new RegisterRecurringExpenseRequest
        {
            Name = "  Gas LP  ",
            EstimatedAmount = 1200.50m,
            PaymentFrequency = PaymentFrequency.Weekly,
            StartDate = new DateOnly(2026, 1, 1),
            NextDueDate = new DateOnly(2026, 1, 8)
        };

        _repositoryMock.Setup(r => r.AddAsync(It.IsAny<RecurringExpense>())).Returns(Task.CompletedTask);
        _repositoryMock.Setup(r => r.GetByIdAsync(It.IsAny<Guid>())).ReturnsAsync((RecurringExpense?)null);

        var useCase = CreateUseCase();
        var result = await useCase.ExecuteAsync(request);

        Assert.Equal("Gas LP", result.Name);
        Assert.Equal(1200.50m, result.EstimatedAmount);
        Assert.Equal(PaymentFrequency.Weekly, result.PaymentFrequency);
        Assert.True(result.IsActive);
        Assert.Null(result.SupplierId);
        Assert.Null(result.ServiceId);
        _repositoryMock.Verify(r => r.AddAsync(It.Is<RecurringExpense>(e => e.IsActive && e.Name == "Gas LP")), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_ValidRequestWithActiveSupplierAndService_ShouldRegister()
    {
        var supplierId = Guid.NewGuid();
        var serviceId = Guid.NewGuid();

        _suppliersRepositoryMock.Setup(r => r.GetByIdAsync(supplierId))
            .ReturnsAsync(new Supplier { Id = supplierId, Name = "CFE", IsActive = true });
        _servicesRepositoryMock.Setup(r => r.GetByIdAsync(serviceId))
            .ReturnsAsync(new Service { Id = serviceId, Name = "Electricidad", IsActive = true });
        _repositoryMock.Setup(r => r.AddAsync(It.IsAny<RecurringExpense>())).Returns(Task.CompletedTask);
        _repositoryMock.Setup(r => r.GetByIdAsync(It.IsAny<Guid>())).ReturnsAsync((RecurringExpense?)null);

        var request = new RegisterRecurringExpenseRequest
        {
            Name = "Luz",
            EstimatedAmount = 3500m,
            PaymentFrequency = PaymentFrequency.Bimonthly,
            StartDate = new DateOnly(2026, 1, 1),
            NextDueDate = new DateOnly(2026, 3, 1),
            SupplierId = supplierId,
            ServiceId = serviceId
        };

        var result = await CreateUseCase().ExecuteAsync(request);

        Assert.Equal(supplierId, result.SupplierId);
        Assert.Equal(serviceId, result.ServiceId);
    }

    [Fact]
    public async Task ExecuteAsync_NegativeAmount_ShouldThrowValidationException()
    {
        var request = new RegisterRecurringExpenseRequest
        {
            Name = "Luz",
            EstimatedAmount = -10m,
            PaymentFrequency = PaymentFrequency.Monthly,
            StartDate = new DateOnly(2026, 1, 1),
            NextDueDate = new DateOnly(2026, 2, 1)
        };

        await Assert.ThrowsAsync<ValidationException>(() => CreateUseCase().ExecuteAsync(request));
        _repositoryMock.Verify(r => r.AddAsync(It.IsAny<RecurringExpense>()), Times.Never);
    }

    [Fact]
    public async Task ExecuteAsync_InvalidFrequency_ShouldThrowValidationException()
    {
        var request = new RegisterRecurringExpenseRequest
        {
            Name = "Luz",
            EstimatedAmount = 100m,
            PaymentFrequency = (PaymentFrequency)999,
            StartDate = new DateOnly(2026, 1, 1),
            NextDueDate = new DateOnly(2026, 2, 1)
        };

        await Assert.ThrowsAsync<ValidationException>(() => CreateUseCase().ExecuteAsync(request));
    }

    [Fact]
    public async Task ExecuteAsync_NextDueDateBeforeStartDate_ShouldThrowValidationException()
    {
        var request = new RegisterRecurringExpenseRequest
        {
            Name = "Luz",
            EstimatedAmount = 100m,
            PaymentFrequency = PaymentFrequency.Monthly,
            StartDate = new DateOnly(2026, 2, 1),
            NextDueDate = new DateOnly(2026, 1, 1)
        };

        await Assert.ThrowsAsync<ValidationException>(() => CreateUseCase().ExecuteAsync(request));
    }

    [Fact]
    public async Task ExecuteAsync_InactiveSupplier_ShouldThrowValidationException()
    {
        var supplierId = Guid.NewGuid();
        _suppliersRepositoryMock.Setup(r => r.GetByIdAsync(supplierId))
            .ReturnsAsync(new Supplier { Id = supplierId, Name = "Proveedor", IsActive = false });

        var request = new RegisterRecurringExpenseRequest
        {
            Name = "Luz",
            EstimatedAmount = 100m,
            PaymentFrequency = PaymentFrequency.Monthly,
            StartDate = new DateOnly(2026, 1, 1),
            NextDueDate = new DateOnly(2026, 2, 1),
            SupplierId = supplierId
        };

        await Assert.ThrowsAsync<ValidationException>(() => CreateUseCase().ExecuteAsync(request));
    }

    [Fact]
    public async Task ExecuteAsync_NonExistentService_ShouldThrowValidationException()
    {
        var serviceId = Guid.NewGuid();
        _servicesRepositoryMock.Setup(r => r.GetByIdAsync(serviceId)).ReturnsAsync((Service?)null);

        var request = new RegisterRecurringExpenseRequest
        {
            Name = "Luz",
            EstimatedAmount = 100m,
            PaymentFrequency = PaymentFrequency.Monthly,
            StartDate = new DateOnly(2026, 1, 1),
            NextDueDate = new DateOnly(2026, 2, 1),
            ServiceId = serviceId
        };

        await Assert.ThrowsAsync<ValidationException>(() => CreateUseCase().ExecuteAsync(request));
    }
}
