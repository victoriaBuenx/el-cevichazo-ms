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

public class UpdateRecurringExpenseUseCaseTests
{
    private readonly Mock<IRecurringExpensesRepository> _repositoryMock = new();
    private readonly Mock<ISuppliersRepository> _suppliersRepositoryMock = new();
    private readonly Mock<IServicesRepository> _servicesRepositoryMock = new();

    private UpdateRecurringExpenseUseCase CreateUseCase() => new(
        _repositoryMock.Object,
        _suppliersRepositoryMock.Object,
        _servicesRepositoryMock.Object);

    [Fact]
    public async Task ExecuteAsync_NonExistentId_ShouldReturnNull()
    {
        var id = Guid.NewGuid();
        _repositoryMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync((RecurringExpense?)null);

        var result = await CreateUseCase().ExecuteAsync(id, new UpdateRecurringExpenseRequest());

        Assert.Null(result);
        _repositoryMock.Verify(r => r.UpdateAsync(It.IsAny<RecurringExpense>()), Times.Never);
    }

    [Fact]
    public async Task ExecuteAsync_ValidRequest_ShouldUpdateFieldsWithoutModifyingIsActive()
    {
        var id = Guid.NewGuid();
        var originalUpdatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var existing = new RecurringExpense
        {
            Id = id,
            Name = "Viejo",
            EstimatedAmount = 500m,
            PaymentFrequency = PaymentFrequency.Monthly,
            StartDate = new DateOnly(2026, 1, 1),
            NextDueDate = new DateOnly(2026, 2, 1),
            IsActive = false,
            UpdatedAt = originalUpdatedAt
        };

        _repositoryMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(existing);
        _repositoryMock.Setup(r => r.UpdateAsync(existing)).Returns(Task.CompletedTask);

        var request = new UpdateRecurringExpenseRequest
        {
            Name = "Nuevo",
            EstimatedAmount = 750m,
            PaymentFrequency = PaymentFrequency.Quarterly,
            StartDate = new DateOnly(2026, 1, 1),
            NextDueDate = new DateOnly(2026, 4, 1)
        };

        var result = await CreateUseCase().ExecuteAsync(id, request);

        Assert.NotNull(result);
        Assert.Equal("Nuevo", result.Name);
        Assert.Equal(750m, result.EstimatedAmount);
        Assert.Equal(PaymentFrequency.Quarterly, result.PaymentFrequency);
        Assert.False(result.IsActive);
        Assert.True(result.UpdatedAt > originalUpdatedAt);
        _repositoryMock.Verify(r => r.UpdateAsync(existing), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_NegativeAmount_ShouldThrowValidationException()
    {
        var id = Guid.NewGuid();
        _repositoryMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(new RecurringExpense { Id = id });

        var request = new UpdateRecurringExpenseRequest
        {
            Name = "Nuevo",
            EstimatedAmount = -1m,
            PaymentFrequency = PaymentFrequency.Monthly,
            StartDate = new DateOnly(2026, 1, 1),
            NextDueDate = new DateOnly(2026, 2, 1)
        };

        await Assert.ThrowsAsync<ValidationException>(() => CreateUseCase().ExecuteAsync(id, request));
        _repositoryMock.Verify(r => r.UpdateAsync(It.IsAny<RecurringExpense>()), Times.Never);
    }
}
