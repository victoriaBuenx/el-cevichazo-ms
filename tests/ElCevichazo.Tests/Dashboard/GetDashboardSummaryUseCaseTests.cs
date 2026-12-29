using ElCevichazo.Application.Dashboard.DTOs;
using ElCevichazo.Application.Dashboard.Interfaces;
using ElCevichazo.Application.Dashboard.UseCases;
using ElCevichazo.Domain.Enums;
using Moq;

namespace ElCevichazo.Tests.Dashboard;

public class GetDashboardSummaryUseCaseTests
{
    private readonly Mock<IDashboardRepository> _repositoryMock = new();

    private GetDashboardSummaryUseCase CreateUseCase()
    {
        return new GetDashboardSummaryUseCase(_repositoryMock.Object);
    }

    private void SetupRepository(
        CurrentMonthTicketMetricsRecord? currentMonthMetrics = null,
        List<DashboardTrendTicketRecord>? trendTickets = null,
        List<DashboardPendingTicketRecord>? pendingTickets = null,
        List<DashboardScheduledServiceRecord>? activeServices = null,
        List<DashboardScheduledRecurringExpenseRecord>? upcomingRecurringExpenses = null)
    {
        _repositoryMock
            .Setup(r => r.GetCurrentMonthTicketMetricsAsync(It.IsAny<DateOnly>(), It.IsAny<DateOnly>()))
            .ReturnsAsync(currentMonthMetrics ?? new CurrentMonthTicketMetricsRecord());

        _repositoryMock
            .Setup(r => r.GetTicketsForTrendRangeAsync(It.IsAny<DateOnly>(), It.IsAny<DateOnly>()))
            .ReturnsAsync(trendTickets ?? new List<DashboardTrendTicketRecord>());

        _repositoryMock
            .Setup(r => r.GetPendingPaymentTicketsAsync())
            .ReturnsAsync(pendingTickets ?? new List<DashboardPendingTicketRecord>());

        _repositoryMock
            .Setup(r => r.GetActiveScheduledServicesAsync())
            .ReturnsAsync(activeServices ?? new List<DashboardScheduledServiceRecord>());

        _repositoryMock
            .Setup(r => r.GetUpcomingActiveRecurringExpensesAsync(It.IsAny<DateOnly>()))
            .ReturnsAsync(upcomingRecurringExpenses ?? new List<DashboardScheduledRecurringExpenseRecord>());
    }

    [Fact]
    public async Task ExecuteAsync_WhenNoRecordsExist_ShouldReturnZeroIndicatorsEmptyTrendAndNoAttentionAlerts()
    {
        SetupRepository();
        var referenceToday = new DateOnly(2026, 12, 29);

        var result = await CreateUseCase().ExecuteAsync(null, referenceToday);

        Assert.Equal("Diciembre 2026", result.Indicators.CurrentPeriodLabel);
        Assert.Equal(new DateOnly(2026, 12, 1), result.Indicators.CurrentMonthStartDate);
        Assert.Equal(new DateOnly(2026, 12, 31), result.Indicators.CurrentMonthEndDate);
        Assert.Equal(0m, result.Indicators.CurrentMonthExpenseAmount);
        Assert.Equal(0m, result.Indicators.CurrentMonthPaidAmount);
        Assert.Equal(0m, result.Indicators.CurrentMonthPendingAmount);
        Assert.Equal(0, result.Indicators.CurrentMonthRegisteredTicketsCount);
        Assert.Equal(0, result.Indicators.PendingPaymentsCount);
        Assert.Equal(0m, result.Indicators.PendingPaymentsAmount);

        Assert.Empty(result.MonthlyExpenseTrend);

        Assert.False(result.Attention.RequiresAttention);
        Assert.Equal(0, result.Attention.TotalAttentionItemsCount);
        Assert.Empty(result.Attention.PendingPayments);
        Assert.Empty(result.Attention.UpcomingServices);
        Assert.Empty(result.Attention.UpcomingRecurringExpenses);
    }

    [Fact]
    public async Task ExecuteAsync_WithStoredRecords_ShouldComputeIndicatorsStrictlyFromTicketsWithoutSummingScheduledObligations()
    {
        var referenceToday = new DateOnly(2026, 12, 29);
        var supplierId = Guid.NewGuid();

        var currentMonthMetrics = new CurrentMonthTicketMetricsRecord
        {
            TotalAmount = 3450.50m,
            PaidAmount = 2650.50m,
            PendingAmount = 800.00m,
            RegisteredTicketsCount = 4
        };

        var pendingTickets = new List<DashboardPendingTicketRecord>
        {
            new()
            {
                TicketId = Guid.NewGuid(),
                Description = "Compra de camarón",
                Amount = 800.00m,
                ExpenseDate = new DateTime(2026, 12, 18, 0, 0, 0, DateTimeKind.Utc),
                PaymentMethod = PaymentMethod.Transfer,
                SupplierId = supplierId,
                SupplierName = "Pescadería Mar Azul"
            },
            new()
            {
                TicketId = Guid.NewGuid(),
                Description = "Factura atrasada noviembre",
                Amount = 1200.00m,
                ExpenseDate = new DateTime(2026, 11, 25, 0, 0, 0, DateTimeKind.Utc),
                PaymentMethod = PaymentMethod.Transfer,
                SupplierId = supplierId,
                SupplierName = "Pescadería Mar Azul"
            }
        };

        var services = new List<DashboardScheduledServiceRecord>
        {
            new()
            {
                ServiceId = Guid.NewGuid(),
                Name = "Luz CFE",
                Amount = 4500m,
                PaymentFrequency = PaymentFrequency.Bimonthly,
                NextDueDate = new DateOnly(2026, 12, 31),
                ReminderEnabled = false
            }
        };

        var recurring = new List<DashboardScheduledRecurringExpenseRecord>
        {
            new()
            {
                RecurringExpenseId = Guid.NewGuid(),
                Name = "Renta del local",
                EstimatedAmount = 15000m,
                PaymentFrequency = PaymentFrequency.Monthly,
                NextDueDate = new DateOnly(2027, 1, 1)
            }
        };

        SetupRepository(
            currentMonthMetrics: currentMonthMetrics,
            pendingTickets: pendingTickets,
            activeServices: services,
            upcomingRecurringExpenses: recurring);

        var result = await CreateUseCase().ExecuteAsync(new DashboardQueryRequest(), referenceToday);

        Assert.Equal(3450.50m, result.Indicators.CurrentMonthExpenseAmount);
        Assert.Equal(2650.50m, result.Indicators.CurrentMonthPaidAmount);
        Assert.Equal(800.00m, result.Indicators.CurrentMonthPendingAmount);
        Assert.Equal(4, result.Indicators.CurrentMonthRegisteredTicketsCount);
        Assert.Equal(2, result.Indicators.PendingPaymentsCount);
        Assert.Equal(2000.00m, result.Indicators.PendingPaymentsAmount);

        Assert.Equal(new DateOnly(2026, 11, 25), result.Attention.PendingPayments[0].ExpenseDate);
        Assert.Equal(new DateOnly(2026, 12, 18), result.Attention.PendingPayments[1].ExpenseDate);

        _repositoryMock.Verify(r => r.GetCurrentMonthTicketMetricsAsync(
            new DateOnly(2026, 12, 1),
            new DateOnly(2026, 12, 31)), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_ShouldGroupMonthlyExpenseTrendChronologicallyAcrossYearBoundary()
    {
        var referenceToday = new DateOnly(2027, 1, 15);
        var trendTickets = new List<DashboardTrendTicketRecord>
        {
            new()
            {
                ExpenseDate = new DateTime(2026, 10, 10, 0, 0, 0, DateTimeKind.Utc),
                Amount = 1000m,
                PaymentStatus = PaymentStatus.Paid
            },
            new()
            {
                ExpenseDate = new DateTime(2026, 12, 5, 0, 0, 0, DateTimeKind.Utc),
                Amount = 1500m,
                PaymentStatus = PaymentStatus.Paid
            },
            new()
            {
                ExpenseDate = new DateTime(2026, 12, 20, 0, 0, 0, DateTimeKind.Utc),
                Amount = 500m,
                PaymentStatus = PaymentStatus.Pending
            },
            new()
            {
                ExpenseDate = new DateTime(2027, 1, 8, 0, 0, 0, DateTimeKind.Utc),
                Amount = 900m,
                PaymentStatus = PaymentStatus.Paid
            }
        };

        SetupRepository(trendTickets: trendTickets);

        var result = await CreateUseCase().ExecuteAsync(
            new DashboardQueryRequest { TrendMonths = 4 },
            referenceToday);

        Assert.Equal(4, result.MonthlyExpenseTrend.Count);

        Assert.Equal("2026-10", result.MonthlyExpenseTrend[0].PeriodKey);
        Assert.Equal(1000m, result.MonthlyExpenseTrend[0].TotalAmount);
        Assert.Equal(1, result.MonthlyExpenseTrend[0].TicketsCount);

        Assert.Equal("2026-11", result.MonthlyExpenseTrend[1].PeriodKey);
        Assert.Equal(0m, result.MonthlyExpenseTrend[1].TotalAmount);
        Assert.Equal(0, result.MonthlyExpenseTrend[1].TicketsCount);

        Assert.Equal("2026-12", result.MonthlyExpenseTrend[2].PeriodKey);
        Assert.Equal(2000m, result.MonthlyExpenseTrend[2].TotalAmount);
        Assert.Equal(1500m, result.MonthlyExpenseTrend[2].PaidAmount);
        Assert.Equal(500m, result.MonthlyExpenseTrend[2].PendingAmount);
        Assert.Equal(2, result.MonthlyExpenseTrend[2].TicketsCount);

        Assert.Equal("2027-01", result.MonthlyExpenseTrend[3].PeriodKey);
        Assert.Equal("Enero 2027", result.MonthlyExpenseTrend[3].PeriodLabel);
        Assert.Equal(900m, result.MonthlyExpenseTrend[3].TotalAmount);

        _repositoryMock.Verify(r => r.GetTicketsForTrendRangeAsync(
            new DateOnly(2026, 10, 1),
            new DateOnly(2027, 1, 31)), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_ShouldFilterServicesByReminderOrDefaultWindowAndComputeOverdueStatus()
    {
        var referenceToday = new DateOnly(2026, 12, 20);

        var activeServices = new List<DashboardScheduledServiceRecord>
        {
            new()
            {
                ServiceId = Guid.NewGuid(),
                Name = "Internet vencido",
                PaymentFrequency = PaymentFrequency.Monthly,
                NextDueDate = new DateOnly(2026, 12, 18),
                ReminderEnabled = false
            },
            new()
            {
                ServiceId = Guid.NewGuid(),
                Name = "Fumigación con recordatorio anticipado",
                PaymentFrequency = PaymentFrequency.Quarterly,
                NextDueDate = new DateOnly(2027, 1, 2),
                ReminderEnabled = true,
                ReminderDaysBefore = 15
            },
            new()
            {
                ServiceId = Guid.NewGuid(),
                Name = "Servicio lejano sin alerta",
                PaymentFrequency = PaymentFrequency.Monthly,
                NextDueDate = new DateOnly(2027, 1, 10),
                ReminderEnabled = false
            }
        };

        var recurringRecords = new List<DashboardScheduledRecurringExpenseRecord>
        {
            new()
            {
                RecurringExpenseId = Guid.NewGuid(),
                Name = "Gas LP",
                EstimatedAmount = 2200m,
                PaymentFrequency = PaymentFrequency.Biweekly,
                NextDueDate = new DateOnly(2026, 12, 23)
            }
        };

        SetupRepository(
            activeServices: activeServices,
            upcomingRecurringExpenses: recurringRecords);

        var result = await CreateUseCase().ExecuteAsync(
            new DashboardQueryRequest { UpcomingDays = 7 },
            referenceToday);

        Assert.True(result.Attention.RequiresAttention);
        Assert.Equal(3, result.Attention.TotalAttentionItemsCount);

        Assert.Equal(2, result.Attention.UpcomingServices.Count);
        Assert.Equal("Internet vencido", result.Attention.UpcomingServices[0].Name);
        Assert.Equal(-2, result.Attention.UpcomingServices[0].DaysUntilDue);
        Assert.True(result.Attention.UpcomingServices[0].IsOverdue);

        Assert.Equal("Fumigación con recordatorio anticipado", result.Attention.UpcomingServices[1].Name);
        Assert.Equal(13, result.Attention.UpcomingServices[1].DaysUntilDue);
        Assert.False(result.Attention.UpcomingServices[1].IsOverdue);

        Assert.Single(result.Attention.UpcomingRecurringExpenses);
        Assert.Equal("Gas LP", result.Attention.UpcomingRecurringExpenses[0].Name);
        Assert.Equal(3, result.Attention.UpcomingRecurringExpenses[0].DaysUntilDue);
        Assert.False(result.Attention.UpcomingRecurringExpenses[0].IsOverdue);

        _repositoryMock.Verify(r => r.GetUpcomingActiveRecurringExpensesAsync(
            new DateOnly(2026, 12, 27)), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_WithInvalidQueryParameters_ShouldThrowArgumentException()
    {
        await Assert.ThrowsAsync<ArgumentException>(() =>
            CreateUseCase().ExecuteAsync(new DashboardQueryRequest { TrendMonths = 0 }));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            CreateUseCase().ExecuteAsync(new DashboardQueryRequest { TrendMonths = 25 }));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            CreateUseCase().ExecuteAsync(new DashboardQueryRequest { UpcomingDays = -1 }));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            CreateUseCase().ExecuteAsync(new DashboardQueryRequest { UpcomingDays = 91 }));

        _repositoryMock.VerifyNoOtherCalls();
    }
}
