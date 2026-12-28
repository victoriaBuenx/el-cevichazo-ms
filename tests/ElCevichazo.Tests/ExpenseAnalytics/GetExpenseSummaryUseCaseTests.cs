using ElCevichazo.Application.ExpenseAnalytics.DTOs;
using ElCevichazo.Application.ExpenseAnalytics.UseCases;
using ElCevichazo.Application.ExpenseHistory.DTOs;
using ElCevichazo.Application.ExpenseHistory.Exceptions;
using ElCevichazo.Application.ExpenseHistory.Interfaces;
using ElCevichazo.Domain.Entities;
using ElCevichazo.Domain.Enums;
using Moq;

namespace ElCevichazo.Tests.ExpenseAnalytics;

public class GetExpenseSummaryUseCaseTests
{
    private readonly Mock<IExpenseHistoryRepository> _repositoryMock = new();

    private GetExpenseSummaryUseCase CreateUseCase()
    {
        return new GetExpenseSummaryUseCase(_repositoryMock.Object);
    }

    private static Supplier CreateSupplier(string name) => new()
    {
        Id = Guid.NewGuid(),
        Name = name,
        Phone = "9988776655",
        IsActive = true
    };

    private void SetupRepository(
        List<ExpenseTicket>? tickets = null,
        List<Service>? services = null,
        List<RecurringExpense>? recurringExpenses = null)
    {
        _repositoryMock
            .Setup(r => r.GetTicketsAsync(It.IsAny<ExpenseHistoryFilterRequest>()))
            .ReturnsAsync(tickets ?? new List<ExpenseTicket>());
        _repositoryMock
            .Setup(r => r.GetServicesAsync(It.IsAny<ExpenseHistoryFilterRequest>()))
            .ReturnsAsync(services ?? new List<Service>());
        _repositoryMock
            .Setup(r => r.GetRecurringExpensesAsync(It.IsAny<ExpenseHistoryFilterRequest>()))
            .ReturnsAsync(recurringExpenses ?? new List<RecurringExpense>());
    }

    [Fact]
    public async Task ExecuteAsync_ShouldCalculateTotalsAndGroupByPeriodSupplierAndCategory()
    {
        var supplierA = CreateSupplier("Pescadería Mar Azul");
        var supplierB = CreateSupplier("Telmex");

        var tickets = new List<ExpenseTicket>
        {
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplierA.Id,
                Supplier = supplierA,
                ExpenseDate = new DateTime(2026, 11, 10, 12, 0, 0, DateTimeKind.Utc),
                Description = "Camarón",
                Amount = 1000m,
                PaymentMethod = PaymentMethod.Cash,
                PaymentStatus = PaymentStatus.Paid
            },
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplierA.Id,
                Supplier = supplierA,
                ExpenseDate = new DateTime(2026, 12, 5, 12, 0, 0, DateTimeKind.Utc),
                Description = "Pescado",
                Amount = 500m,
                PaymentMethod = PaymentMethod.Transfer,
                PaymentStatus = PaymentStatus.Paid
            }
        };

        var services = new List<Service>
        {
            new()
            {
                Id = Guid.NewGuid(),
                Name = "Internet",
                SupplierId = supplierB.Id,
                Supplier = supplierB,
                Amount = 500m,
                PaymentFrequency = PaymentFrequency.Monthly,
                NextDueDate = new DateOnly(2026, 12, 15)
            },
            new()
            {
                Id = Guid.NewGuid(),
                Name = "Mantenimiento sin monto",
                SupplierId = null,
                Amount = null,
                PaymentFrequency = PaymentFrequency.OneTime,
                NextDueDate = null,
                CreatedAt = new DateTime(2026, 12, 20, 8, 0, 0, DateTimeKind.Utc)
            }
        };

        var recurring = new List<RecurringExpense>
        {
            new()
            {
                Id = Guid.NewGuid(),
                Name = "Renta",
                SupplierId = supplierA.Id,
                Supplier = supplierA,
                EstimatedAmount = 2000m,
                PaymentFrequency = PaymentFrequency.Monthly,
                StartDate = new DateOnly(2026, 11, 1),
                NextDueDate = new DateOnly(2026, 12, 1)
            }
        };

        SetupRepository(tickets, services, recurring);

        var result = await CreateUseCase().ExecuteAsync(new ExpenseSummaryFilterRequest
        {
            GroupBy = ExpensePeriodGrouping.Month
        });

        Assert.Equal(4000m, result.TotalAmount);
        Assert.Equal(5, result.TotalCount);
        Assert.Equal(800m, result.AverageAmount);

        Assert.Equal(2, result.ByPeriod.Count);
        Assert.Equal("2026-11", result.ByPeriod[0].PeriodKey);
        Assert.Equal("Noviembre 2026", result.ByPeriod[0].PeriodLabel);
        Assert.Equal(3000m, result.ByPeriod[0].TotalAmount);
        Assert.Equal(2, result.ByPeriod[0].Count);
        Assert.Equal(75m, result.ByPeriod[0].Percentage);

        Assert.Equal("2026-12", result.ByPeriod[1].PeriodKey);
        Assert.Equal("Diciembre 2026", result.ByPeriod[1].PeriodLabel);
        Assert.Equal(1000m, result.ByPeriod[1].TotalAmount);
        Assert.Equal(3, result.ByPeriod[1].Count);
        Assert.Equal(25m, result.ByPeriod[1].Percentage);

        Assert.Equal(3, result.BySupplier.Count);
        Assert.Equal(supplierA.Id, result.BySupplier[0].SupplierId);
        Assert.Equal("Pescadería Mar Azul", result.BySupplier[0].SupplierName);
        Assert.Equal(3500m, result.BySupplier[0].TotalAmount);
        Assert.Equal(3, result.BySupplier[0].Count);
        Assert.Equal(87.5m, result.BySupplier[0].Percentage);

        Assert.Equal(supplierB.Id, result.BySupplier[1].SupplierId);
        Assert.Equal(500m, result.BySupplier[1].TotalAmount);
        Assert.Equal(12.5m, result.BySupplier[1].Percentage);

        Assert.Null(result.BySupplier[2].SupplierId);
        Assert.Equal("Sin proveedor asociado", result.BySupplier[2].SupplierName);
        Assert.Equal(0m, result.BySupplier[2].TotalAmount);
        Assert.Equal(1, result.BySupplier[2].Count);

        Assert.Equal(3, result.ByCategory.Count);
        Assert.Equal(ExpenseType.Recurring, result.ByCategory[0].Category);
        Assert.Equal("Gasto recurrente", result.ByCategory[0].CategoryLabel);
        Assert.Equal(2000m, result.ByCategory[0].TotalAmount);
        Assert.Equal(50m, result.ByCategory[0].Percentage);

        Assert.Equal(ExpenseType.Ticket, result.ByCategory[1].Category);
        Assert.Equal(1500m, result.ByCategory[1].TotalAmount);
        Assert.Equal(37.5m, result.ByCategory[1].Percentage);

        Assert.Equal(ExpenseType.Service, result.ByCategory[2].Category);
        Assert.Equal(500m, result.ByCategory[2].TotalAmount);
        Assert.Equal(2, result.ByCategory[2].Count);
        Assert.Equal(12.5m, result.ByCategory[2].Percentage);
    }

    [Fact]
    public async Task ExecuteAsync_GroupByDay_ShouldGroupEachDaySeparately()
    {
        var supplier = CreateSupplier("Hielera");
        var tickets = new List<ExpenseTicket>
        {
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                Supplier = supplier,
                ExpenseDate = new DateTime(2026, 12, 10, 9, 0, 0, DateTimeKind.Utc),
                Description = "Hielo mañana",
                Amount = 200m
            },
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                Supplier = supplier,
                ExpenseDate = new DateTime(2026, 12, 10, 18, 0, 0, DateTimeKind.Utc),
                Description = "Hielo tarde",
                Amount = 300m
            },
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                Supplier = supplier,
                ExpenseDate = new DateTime(2026, 12, 11, 10, 0, 0, DateTimeKind.Utc),
                Description = "Hielo día siguiente",
                Amount = 500m
            }
        };

        SetupRepository(tickets: tickets);

        var result = await CreateUseCase().ExecuteAsync(new ExpenseSummaryFilterRequest
        {
            GroupBy = ExpensePeriodGrouping.Day
        });

        Assert.Equal(2, result.ByPeriod.Count);
        Assert.Equal("2026-12-10", result.ByPeriod[0].PeriodKey);
        Assert.Equal(500m, result.ByPeriod[0].TotalAmount);
        Assert.Equal(2, result.ByPeriod[0].Count);

        Assert.Equal("2026-12-11", result.ByPeriod[1].PeriodKey);
        Assert.Equal(500m, result.ByPeriod[1].TotalAmount);
        Assert.Equal(1, result.ByPeriod[1].Count);
    }

    [Fact]
    public async Task ExecuteAsync_GroupByWeekAndYear_ShouldComputeIsoWeekAndYearBuckets()
    {
        var supplier = CreateSupplier("Proveedor");
        var tickets = new List<ExpenseTicket>
        {
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                Supplier = supplier,
                ExpenseDate = new DateTime(2026, 12, 7, 10, 0, 0, DateTimeKind.Utc),
                Description = "A",
                Amount = 100m
            },
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                Supplier = supplier,
                ExpenseDate = new DateTime(2026, 12, 13, 10, 0, 0, DateTimeKind.Utc),
                Description = "B",
                Amount = 200m
            },
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                Supplier = supplier,
                ExpenseDate = new DateTime(2027, 1, 5, 10, 0, 0, DateTimeKind.Utc),
                Description = "C",
                Amount = 300m
            }
        };

        SetupRepository(tickets: tickets);

        var weekly = await CreateUseCase().ExecuteAsync(new ExpenseSummaryFilterRequest
        {
            GroupBy = ExpensePeriodGrouping.Week
        });

        Assert.Equal(2, weekly.ByPeriod.Count);
        Assert.Equal("2026-W50", weekly.ByPeriod[0].PeriodKey);
        Assert.Equal(new DateOnly(2026, 12, 7), weekly.ByPeriod[0].PeriodStart);
        Assert.Equal(new DateOnly(2026, 12, 13), weekly.ByPeriod[0].PeriodEnd);
        Assert.Equal(300m, weekly.ByPeriod[0].TotalAmount);
        Assert.Equal(2, weekly.ByPeriod[0].Count);

        var yearly = await CreateUseCase().ExecuteAsync(new ExpenseSummaryFilterRequest
        {
            GroupBy = ExpensePeriodGrouping.Year
        });

        Assert.Equal(2, yearly.ByPeriod.Count);
        Assert.Equal("2026", yearly.ByPeriod[0].PeriodKey);
        Assert.Equal(300m, yearly.ByPeriod[0].TotalAmount);
        Assert.Equal("2027", yearly.ByPeriod[1].PeriodKey);
        Assert.Equal(300m, yearly.ByPeriod[1].TotalAmount);
    }

    [Fact]
    public async Task ExecuteAsync_WithCategoryFilter_ShouldOnlyQueryThatSource()
    {
        SetupRepository();

        await CreateUseCase().ExecuteAsync(new ExpenseSummaryFilterRequest
        {
            Category = ExpenseType.Ticket
        });

        _repositoryMock.Verify(r => r.GetTicketsAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Once);
        _repositoryMock.Verify(r => r.GetServicesAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Never);
        _repositoryMock.Verify(r => r.GetRecurringExpensesAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Never);
    }

    [Fact]
    public async Task ExecuteAsync_WhenNoExpenses_ShouldReturnZeroTotalsAndEmptyGroups()
    {
        SetupRepository();

        var result = await CreateUseCase().ExecuteAsync(null);

        Assert.Equal(0m, result.TotalAmount);
        Assert.Equal(0, result.TotalCount);
        Assert.Equal(0m, result.AverageAmount);
        Assert.Empty(result.ByPeriod);
        Assert.Empty(result.BySupplier);
        Assert.Empty(result.ByCategory);
    }

    [Fact]
    public async Task ExecuteAsync_WithInvalidDateRange_ShouldThrowInvalidDateRangeException()
    {
        var filter = new ExpenseSummaryFilterRequest
        {
            StartDate = new DateOnly(2026, 12, 31),
            EndDate = new DateOnly(2026, 12, 1)
        };

        await Assert.ThrowsAsync<InvalidDateRangeException>(() => CreateUseCase().ExecuteAsync(filter));
        _repositoryMock.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task ExecuteAsync_WithSupplierAndWithoutSupplier_ShouldThrowArgumentException()
    {
        var filter = new ExpenseSummaryFilterRequest
        {
            SupplierId = Guid.NewGuid(),
            WithoutSupplier = true
        };

        await Assert.ThrowsAsync<ArgumentException>(() => CreateUseCase().ExecuteAsync(filter));
        _repositoryMock.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task ExecuteAsync_WithInvalidGroupByOrCategory_ShouldThrowArgumentException()
    {
        await Assert.ThrowsAsync<ArgumentException>(() =>
            CreateUseCase().ExecuteAsync(new ExpenseSummaryFilterRequest { GroupBy = (ExpensePeriodGrouping)99 }));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            CreateUseCase().ExecuteAsync(new ExpenseSummaryFilterRequest { Category = (ExpenseType)99 }));
    }
}
