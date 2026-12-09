using ElCevichazo.Application.RecurringExpenses.Interfaces;
using ElCevichazo.Application.RecurringExpenses.UseCases;
using ElCevichazo.Domain.Entities;
using ElCevichazo.Domain.Enums;
using Moq;
using Xunit;

namespace ElCevichazo.Tests.RecurringExpenses;

public class GetRecurringExpensesUseCaseTests
{
    [Fact]
    public async Task ExecuteAsync_ShouldReturnAllRecurringExpensesWithSupplierAndServiceNames()
    {
        var repositoryMock = new Mock<IRecurringExpensesRepository>();
        var supplierId = Guid.NewGuid();
        var serviceId = Guid.NewGuid();

        var items = new List<RecurringExpense>
        {
            new()
            {
                Id = Guid.NewGuid(),
                Name = "Renta del local",
                EstimatedAmount = 15000m,
                PaymentFrequency = PaymentFrequency.Monthly,
                StartDate = new DateOnly(2026, 1, 1),
                NextDueDate = new DateOnly(2026, 2, 1),
                SupplierId = supplierId,
                Supplier = new Supplier { Id = supplierId, Name = "Inmobiliaria Centro" },
                ServiceId = serviceId,
                Service = new Service { Id = serviceId, Name = "Arrendamiento" },
                IsActive = true
            },
            new()
            {
                Id = Guid.NewGuid(),
                Name = "Internet",
                EstimatedAmount = 800m,
                PaymentFrequency = PaymentFrequency.Monthly,
                StartDate = new DateOnly(2026, 1, 5),
                NextDueDate = new DateOnly(2026, 2, 5),
                IsActive = false
            }
        };

        repositoryMock.Setup(r => r.GetAllAsync()).ReturnsAsync(items);

        var useCase = new GetRecurringExpensesUseCase(repositoryMock.Object);

        var result = await useCase.ExecuteAsync();

        Assert.Equal(2, result.Count);
        Assert.Equal("Renta del local", result[0].Name);
        Assert.Equal("Inmobiliaria Centro", result[0].SupplierName);
        Assert.Equal("Arrendamiento", result[0].ServiceName);
        Assert.Null(result[1].SupplierName);
        Assert.Null(result[1].ServiceName);
        repositoryMock.Verify(r => r.GetAllAsync(), Times.Once);
    }
}
