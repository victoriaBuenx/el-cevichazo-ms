using ElCevichazo.Application.RecurringExpenses.DTOs;
using ElCevichazo.Application.RecurringExpenses.Interfaces;
using ElCevichazo.Application.RecurringExpenses.UseCases;
using ElCevichazo.Domain.Entities;
using Moq;
using Xunit;

namespace ElCevichazo.Tests.RecurringExpenses;

public class UpdateRecurringExpenseStatusUseCaseTests
{
    [Fact]
    public async Task ExecuteAsync_NonExistentId_ShouldReturnNull()
    {
        var repositoryMock = new Mock<IRecurringExpensesRepository>();
        var id = Guid.NewGuid();
        repositoryMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync((RecurringExpense?)null);

        var useCase = new UpdateRecurringExpenseStatusUseCase(repositoryMock.Object);
        var result = await useCase.ExecuteAsync(id, new UpdateRecurringExpenseStatusRequest { IsActive = false });

        Assert.Null(result);
        repositoryMock.Verify(r => r.UpdateAsync(It.IsAny<RecurringExpense>()), Times.Never);
    }

    [Fact]
    public async Task ExecuteAsync_ExistingId_ShouldUpdateStatusAndTimestamp()
    {
        var repositoryMock = new Mock<IRecurringExpensesRepository>();
        var id = Guid.NewGuid();
        var originalUpdatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var existing = new RecurringExpense
        {
            Id = id,
            Name = "Agua",
            IsActive = true,
            UpdatedAt = originalUpdatedAt
        };

        repositoryMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(existing);
        repositoryMock.Setup(r => r.UpdateAsync(existing)).Returns(Task.CompletedTask);

        var useCase = new UpdateRecurringExpenseStatusUseCase(repositoryMock.Object);
        var result = await useCase.ExecuteAsync(id, new UpdateRecurringExpenseStatusRequest { IsActive = false });

        Assert.NotNull(result);
        Assert.False(result.IsActive);
        Assert.True(result.UpdatedAt > originalUpdatedAt);
        repositoryMock.Verify(r => r.UpdateAsync(existing), Times.Once);
    }
}
