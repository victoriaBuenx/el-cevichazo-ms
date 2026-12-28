using ElCevichazo.Application.ExpenseHistory.DTOs;
using ElCevichazo.Application.ExpenseHistory.Exceptions;
using ElCevichazo.Application.ExpenseHistory.Interfaces;
using ElCevichazo.Application.ExpenseHistory.UseCases;
using ElCevichazo.Domain.Entities;
using ElCevichazo.Domain.Enums;
using Moq;

namespace ElCevichazo.Tests.ExpenseHistory;

public class GetExpenseHistoryUseCaseTests
{
    private readonly Mock<IExpenseHistoryRepository> _repositoryMock = new();

    private GetExpenseHistoryUseCase CreateUseCase()
    {
        return new GetExpenseHistoryUseCase(_repositoryMock.Object);
    }

    private static Supplier CreateSupplier(string name = "Pescadería Mar Azul") => new()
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
    public async Task ExecuteAsync_WithoutType_ShouldQueryAllSourcesAndMergeResults()
    {
        var supplier = CreateSupplier();
        var ticket = new ExpenseTicket
        {
            Id = Guid.NewGuid(),
            SupplierId = supplier.Id,
            Supplier = supplier,
            ExpenseDate = new DateTime(2026, 12, 10, 15, 0, 0, DateTimeKind.Utc),
            Description = "Compra de mariscos",
            Amount = 1850m,
            PaymentMethod = PaymentMethod.Cash,
            PaymentStatus = PaymentStatus.Paid
        };
        var service = new Service
        {
            Id = Guid.NewGuid(),
            Name = "Internet",
            PaymentFrequency = PaymentFrequency.Monthly,
            NextDueDate = new DateOnly(2026, 12, 20),
            Amount = 599m
        };
        var recurring = new RecurringExpense
        {
            Id = Guid.NewGuid(),
            Name = "Renta del local",
            EstimatedAmount = 12000m,
            PaymentFrequency = PaymentFrequency.Monthly,
            StartDate = new DateOnly(2026, 12, 1),
            NextDueDate = new DateOnly(2027, 1, 1)
        };

        SetupRepository(
            new List<ExpenseTicket> { ticket },
            new List<Service> { service },
            new List<RecurringExpense> { recurring });

        var result = await CreateUseCase().ExecuteAsync(new ExpenseHistoryFilterRequest());

        Assert.Equal(3, result.Count);
        _repositoryMock.Verify(r => r.GetTicketsAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Once);
        _repositoryMock.Verify(r => r.GetServicesAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Once);
        _repositoryMock.Verify(r => r.GetRecurringExpensesAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_WithTicketType_ShouldOnlyQueryTickets()
    {
        SetupRepository();

        await CreateUseCase().ExecuteAsync(new ExpenseHistoryFilterRequest { Type = ExpenseType.Ticket });

        _repositoryMock.Verify(r => r.GetTicketsAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Once);
        _repositoryMock.Verify(r => r.GetServicesAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Never);
        _repositoryMock.Verify(r => r.GetRecurringExpensesAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Never);
    }

    [Fact]
    public async Task ExecuteAsync_WithServiceType_ShouldOnlyQueryServices()
    {
        SetupRepository();

        await CreateUseCase().ExecuteAsync(new ExpenseHistoryFilterRequest { Type = ExpenseType.Service });

        _repositoryMock.Verify(r => r.GetTicketsAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Never);
        _repositoryMock.Verify(r => r.GetServicesAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Once);
        _repositoryMock.Verify(r => r.GetRecurringExpensesAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Never);
    }

    [Fact]
    public async Task ExecuteAsync_WithInvalidDateRange_ShouldThrowInvalidDateRangeException()
    {
        var filter = new ExpenseHistoryFilterRequest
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
        var filter = new ExpenseHistoryFilterRequest
        {
            SupplierId = Guid.NewGuid(),
            WithoutSupplier = true
        };

        await Assert.ThrowsAsync<ArgumentException>(() => CreateUseCase().ExecuteAsync(filter));
        _repositoryMock.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task ExecuteAsync_WithInvalidType_ShouldThrowArgumentException()
    {
        var filter = new ExpenseHistoryFilterRequest { Type = (ExpenseType)99 };

        await Assert.ThrowsAsync<ArgumentException>(() => CreateUseCase().ExecuteAsync(filter));
    }

    [Fact]
    public async Task ExecuteAsync_ShouldTrimSearchAndPassNormalizedFilterToRepository()
    {
        SetupRepository();
        var supplierId = Guid.NewGuid();

        await CreateUseCase().ExecuteAsync(new ExpenseHistoryFilterRequest
        {
            Type = ExpenseType.Ticket,
            SupplierId = supplierId,
            Search = "   mariscos  "
        });

        _repositoryMock.Verify(r => r.GetTicketsAsync(It.Is<ExpenseHistoryFilterRequest>(f =>
            f.Search == "mariscos" && f.SupplierId == supplierId)), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_WithBlankSearch_ShouldPassNullSearch()
    {
        SetupRepository();

        await CreateUseCase().ExecuteAsync(new ExpenseHistoryFilterRequest
        {
            Type = ExpenseType.Recurring,
            Search = "   "
        });

        _repositoryMock.Verify(r => r.GetRecurringExpensesAsync(It.Is<ExpenseHistoryFilterRequest>(f =>
            f.Search == null)), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_ShouldMapReferenceDatesAndSortDescending()
    {
        var supplier = CreateSupplier();
        var ticket = new ExpenseTicket
        {
            Id = Guid.NewGuid(),
            SupplierId = supplier.Id,
            Supplier = supplier,
            ExpenseDate = new DateTime(2026, 12, 5, 18, 30, 0, DateTimeKind.Utc),
            Description = "Compra de hielo",
            Amount = 350m,
            PaymentMethod = PaymentMethod.Transfer,
            PaymentStatus = PaymentStatus.Pending
        };
        var serviceWithoutDueDate = new Service
        {
            Id = Guid.NewGuid(),
            Name = "Mantenimiento",
            PaymentFrequency = PaymentFrequency.OneTime,
            NextDueDate = null,
            CreatedAt = new DateTime(2026, 12, 15, 10, 0, 0, DateTimeKind.Utc)
        };
        var serviceRef = new Service { Id = Guid.NewGuid(), Name = "Luz" };
        var recurring = new RecurringExpense
        {
            Id = Guid.NewGuid(),
            Name = "Pago de luz",
            EstimatedAmount = 800m,
            PaymentFrequency = PaymentFrequency.Bimonthly,
            StartDate = new DateOnly(2026, 12, 10),
            NextDueDate = new DateOnly(2027, 2, 10),
            ServiceId = serviceRef.Id,
            Service = serviceRef
        };

        SetupRepository(
            new List<ExpenseTicket> { ticket },
            new List<Service> { serviceWithoutDueDate },
            new List<RecurringExpense> { recurring });

        var result = await CreateUseCase().ExecuteAsync(new ExpenseHistoryFilterRequest());

        Assert.Equal(3, result.Count);

        Assert.Equal(ExpenseType.Service, result[0].ExpenseType);
        Assert.Equal(new DateOnly(2026, 12, 15), result[0].Date);
        Assert.Equal("Fecha de registro", result[0].DateLabel);
        Assert.Null(result[0].SupplierId);

        Assert.Equal(ExpenseType.Recurring, result[1].ExpenseType);
        Assert.Equal(new DateOnly(2026, 12, 10), result[1].Date);
        Assert.Equal("Luz", result[1].AssociatedServiceName);
        Assert.Equal("Servicio: Luz", result[1].SecondaryDetail);

        Assert.Equal(ExpenseType.Ticket, result[2].ExpenseType);
        Assert.Equal(new DateOnly(2026, 12, 5), result[2].Date);
        Assert.Equal($"ticket-{ticket.Id}", result[2].Id);
        Assert.Equal("Pescadería Mar Azul", result[2].SupplierName);
        Assert.Equal(PaymentStatus.Pending, result[2].PaymentStatus);
    }

    [Fact]
    public async Task ExecuteAsync_WithNullRequest_ShouldQueryAllSources()
    {
        SetupRepository();

        var result = await CreateUseCase().ExecuteAsync(null);

        Assert.Empty(result);
        _repositoryMock.Verify(r => r.GetTicketsAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Once);
        _repositoryMock.Verify(r => r.GetServicesAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Once);
        _repositoryMock.Verify(r => r.GetRecurringExpensesAsync(It.IsAny<ExpenseHistoryFilterRequest>()), Times.Once);
    }
}
