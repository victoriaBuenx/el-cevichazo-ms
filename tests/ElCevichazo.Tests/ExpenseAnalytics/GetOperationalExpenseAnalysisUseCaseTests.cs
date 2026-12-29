using ElCevichazo.Application.ExpenseAnalytics.DTOs;
using ElCevichazo.Application.ExpenseAnalytics.Interfaces;
using ElCevichazo.Application.ExpenseAnalytics.UseCases;
using ElCevichazo.Application.ExpenseHistory.Exceptions;
using ElCevichazo.Domain.Entities;
using ElCevichazo.Domain.Enums;
using Moq;

namespace ElCevichazo.Tests.ExpenseAnalytics;

public class GetOperationalExpenseAnalysisUseCaseTests
{
    private readonly Mock<IExpenseAnalyticsRepository> _repositoryMock = new();

    private GetOperationalExpenseAnalysisUseCase CreateUseCase()
    {
        return new GetOperationalExpenseAnalysisUseCase(_repositoryMock.Object);
    }

    private static Supplier CreateSupplier(string name) => new()
    {
        Id = Guid.NewGuid(),
        Name = name,
        Phone = "9988776655",
        IsActive = true
    };

    private static ExpenseTicketAnalyticsRow CreateTicket(
        Supplier supplier,
        string isoDate,
        decimal amount,
        PaymentMethod method,
        PaymentStatus status)
    {
        var date = DateOnly.Parse(isoDate);
        return new ExpenseTicketAnalyticsRow
        {
            Id = Guid.NewGuid(),
            SupplierId = supplier.Id,
            SupplierName = supplier.Name,
            ExpenseDate = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
            Amount = amount,
            PaymentMethod = method,
            PaymentStatus = status
        };
    }

    private void SetupInMemoryStore(List<ExpenseTicketAnalyticsRow> storedTickets)
    {
        _repositoryMock
            .Setup(r => r.AnyRegisteredTicketsAsync())
            .ReturnsAsync(storedTickets.Count > 0);

        _repositoryMock
            .Setup(r => r.GetFilteredTicketsAsync(It.IsAny<ExpenseTicketAnalyticsFilter>()))
            .ReturnsAsync((ExpenseTicketAnalyticsFilter f) =>
            {
                return storedTickets
                    .Where(t =>
                    {
                        var d = DateOnly.FromDateTime(t.ExpenseDate);
                        if (f.StartDate.HasValue && d < f.StartDate.Value) return false;
                        if (f.EndDate.HasValue && d > f.EndDate.Value) return false;
                        if (f.SupplierId.HasValue && t.SupplierId != f.SupplierId.Value) return false;
                        if (f.PaymentMethod.HasValue && t.PaymentMethod != f.PaymentMethod.Value) return false;
                        if (f.PaymentStatus.HasValue && t.PaymentStatus != f.PaymentStatus.Value) return false;
                        return true;
                    })
                    .OrderByDescending(t => t.ExpenseDate)
                    .ToList();
            });

        _repositoryMock
            .Setup(r => r.GetAvailableMonthsAsync(It.IsAny<ExpenseTicketAnalyticsFilter>()))
            .ReturnsAsync((ExpenseTicketAnalyticsFilter f) =>
            {
                return storedTickets
                    .Where(t =>
                    {
                        if (f.SupplierId.HasValue && t.SupplierId != f.SupplierId.Value) return false;
                        if (f.PaymentMethod.HasValue && t.PaymentMethod != f.PaymentMethod.Value) return false;
                        if (f.PaymentStatus.HasValue && t.PaymentStatus != f.PaymentStatus.Value) return false;
                        return true;
                    })
                    .GroupBy(t => new { t.ExpenseDate.Year, t.ExpenseDate.Month })
                    .Select(g => new ExpenseMonthAggregate
                    {
                        Year = g.Key.Year,
                        Month = g.Key.Month,
                        Count = g.Count(),
                        TotalAmount = g.Sum(x => x.Amount)
                    })
                    .OrderByDescending(m => m.Year)
                    .ThenByDescending(m => m.Month)
                    .ToList();
            });
    }

    [Fact]
    public async Task ExecuteAsync_ShouldMaintainExactCorrespondenceBetweenIndicatorsSeriesAndStoredTickets()
    {
        var mariscos = CreateSupplier("Pescadería Mar Azul");
        var hielera = CreateSupplier("Hielera del Puerto");
        var abarrotes = CreateSupplier("Abarrotes La Costa");

        var stored = new List<ExpenseTicketAnalyticsRow>
        {
            CreateTicket(mariscos, "2026-11-10", 1200m, PaymentMethod.Cash, PaymentStatus.Paid),
            CreateTicket(hielera, "2026-11-22", 400m, PaymentMethod.Cash, PaymentStatus.Paid),
            CreateTicket(mariscos, "2026-12-05", 2000m, PaymentMethod.Transfer, PaymentStatus.Paid),
            CreateTicket(mariscos, "2026-12-12", 800m, PaymentMethod.Transfer, PaymentStatus.Pending),
            CreateTicket(abarrotes, "2026-12-18", 600m, PaymentMethod.Cash, PaymentStatus.Paid)
        };

        SetupInMemoryStore(stored);

        var result = await CreateUseCase().ExecuteAsync(new ExpenseAnalysisQueryRequest
        {
            Preset = "todos"
        });

        Assert.True(result.HasAnyRegisteredExpenses);
        Assert.Equal(5000m, result.Indicators.TotalAmount);
        Assert.Equal(4200m, result.Indicators.PaidAmount);
        Assert.Equal(800m, result.Indicators.PendingAmount);
        Assert.Equal(5, result.Indicators.TotalCount);
        Assert.Equal(4, result.Indicators.PaidCount);
        Assert.Equal(1, result.Indicators.PendingCount);
        Assert.Equal(1000m, result.Indicators.AverageAmount);
        Assert.Equal(2000m, result.Indicators.MaxAmount);
        Assert.Equal(400m, result.Indicators.MinAmount);
        Assert.Equal(3, result.Indicators.ActiveSuppliersCount);

        Assert.NotNull(result.Indicators.TopSupplier);
        Assert.Equal(mariscos.Id, result.Indicators.TopSupplier!.SupplierId);
        Assert.Equal(4000m, result.Indicators.TopSupplier.TotalAmount);
        Assert.Equal(80m, result.Indicators.TopSupplier.Percentage);

        // Invariantes de correspondencia entre KPIs y agrupaciones
        Assert.Equal(result.Indicators.TotalAmount, result.ByPeriod.Sum(p => p.TotalAmount));
        Assert.Equal(result.Indicators.TotalCount, result.ByPeriod.Sum(p => p.Count));
        Assert.Equal(result.Indicators.TotalAmount, result.BySupplier.Sum(s => s.TotalAmount));
        Assert.Equal(result.Indicators.TotalCount, result.BySupplier.Sum(s => s.Count));
        Assert.Equal(result.Indicators.TotalAmount, result.ByPaymentMethod.Sum(m => m.TotalAmount));
        Assert.Equal(result.Indicators.TotalAmount, result.ByPaymentStatus.Sum(s => s.TotalAmount));

        // Comparación automática en vista general compara dic 2026 (3400) vs nov 2026 (1600)
        Assert.True(result.AutomaticComparison.HasSufficientData);
        Assert.Equal(1800m, result.AutomaticComparison.TotalDifference);
        Assert.Equal(112.5m, result.AutomaticComparison.TotalVariationPct);
    }

    [Fact]
    public async Task ExecuteAsync_WithFilters_ShouldDelegateAllCriteriaToRepository()
    {
        var mariscos = CreateSupplier("Pescadería Mar Azul");
        var hielera = CreateSupplier("Hielera del Puerto");

        var stored = new List<ExpenseTicketAnalyticsRow>
        {
            CreateTicket(mariscos, "2026-12-03", 1500m, PaymentMethod.Transfer, PaymentStatus.Pending),
            CreateTicket(mariscos, "2026-12-10", 900m, PaymentMethod.Cash, PaymentStatus.Paid),
            CreateTicket(hielera, "2026-12-11", 500m, PaymentMethod.Transfer, PaymentStatus.Pending)
        };

        SetupInMemoryStore(stored);

        var query = new ExpenseAnalysisQueryRequest
        {
            Preset = "personalizado",
            StartDate = new DateOnly(2026, 12, 1),
            EndDate = new DateOnly(2026, 12, 15),
            SupplierId = mariscos.Id,
            PaymentMethod = PaymentMethod.Transfer,
            PaymentStatus = PaymentStatus.Pending
        };

        var result = await CreateUseCase().ExecuteAsync(query);

        Assert.Equal(1500m, result.Indicators.TotalAmount);
        Assert.Equal(1, result.Indicators.TotalCount);
        Assert.Equal(ExpensePeriodGrouping.Day, result.EffectiveGroupBy);
        Assert.Equal(15, result.ByPeriod.Count); // 15 días continuos entre 1 y 15 de diciembre

        _repositoryMock.Verify(r => r.GetFilteredTicketsAsync(It.Is<ExpenseTicketAnalyticsFilter>(f =>
            f.StartDate == new DateOnly(2026, 12, 1) &&
            f.EndDate == new DateOnly(2026, 12, 15) &&
            f.SupplierId == mariscos.Id &&
            f.PaymentMethod == PaymentMethod.Transfer &&
            f.PaymentStatus == PaymentStatus.Pending)), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_WithPresetWithoutExplicitDates_ShouldResolveDatesInBackend()
    {
        var supplier = CreateSupplier("Proveedor");
        SetupInMemoryStore(new List<ExpenseTicketAnalyticsRow>
        {
            CreateTicket(supplier, "2026-12-10", 750m, PaymentMethod.Cash, PaymentStatus.Paid),
            CreateTicket(supplier, "2026-11-10", 500m, PaymentMethod.Cash, PaymentStatus.Paid)
        });

        var referenceToday = new DateOnly(2026, 12, 29);
        var result = await CreateUseCase().ExecuteAsync(
            new ExpenseAnalysisQueryRequest { Preset = "este_mes" },
            referenceToday);

        Assert.Equal(new DateOnly(2026, 12, 1), result.AppliedStartDate);
        Assert.Equal(new DateOnly(2026, 12, 29), result.AppliedEndDate);
        Assert.Equal(750m, result.Indicators.TotalAmount);
        Assert.True(result.AutomaticComparison.HasSufficientData);
        Assert.Equal(250m, result.AutomaticComparison.TotalDifference);
        Assert.Equal(50m, result.AutomaticComparison.TotalVariationPct);
    }

    [Fact]
    public async Task ExecuteAsync_MonthComparison_ShouldComputeVariationsAndHandleNewSuppliersSafely()
    {
        var provA = CreateSupplier("Proveedor A");
        var provNuevo = CreateSupplier("Proveedor Nuevo Dic");

        SetupInMemoryStore(new List<ExpenseTicketAnalyticsRow>
        {
            CreateTicket(provA, "2026-10-15", 1000m, PaymentMethod.Cash, PaymentStatus.Paid),
            CreateTicket(provA, "2026-12-08", 800m, PaymentMethod.Cash, PaymentStatus.Paid),
            CreateTicket(provNuevo, "2026-12-19", 700m, PaymentMethod.Transfer, PaymentStatus.Paid)
        });

        var result = await CreateUseCase().ExecuteAsync(new ExpenseAnalysisQueryRequest
        {
            ComparisonMode = "meses",
            CompareMonth = "2026-12",
            ReferenceMonth = "2026-10"
        });

        Assert.True(result.ActiveComparison.HasSufficientData);
        Assert.Equal(500m, result.ActiveComparison.TotalDifference);
        Assert.Equal(50m, result.ActiveComparison.TotalVariationPct);

        var varNuevo = result.ActiveComparison.BySupplier.Single(s => s.Id == provNuevo.Id.ToString());
        Assert.Equal("nuevo", varNuevo.VariationStatus);
        Assert.Null(varNuevo.VariationPct);
        Assert.Equal(700m, varNuevo.AmountDifference);
    }

    [Fact]
    public async Task ExecuteAsync_WhenReferencePeriodHasNoRecords_ShouldMarkInsufficientComparisonData()
    {
        var supplier = CreateSupplier("Proveedor");
        SetupInMemoryStore(new List<ExpenseTicketAnalyticsRow>
        {
            CreateTicket(supplier, "2026-12-15", 1200m, PaymentMethod.Cash, PaymentStatus.Paid)
        });

        var result = await CreateUseCase().ExecuteAsync(new ExpenseAnalysisQueryRequest
        {
            Preset = "personalizado",
            StartDate = new DateOnly(2026, 12, 1),
            EndDate = new DateOnly(2026, 12, 31)
        });

        Assert.False(result.AutomaticComparison.HasSufficientData);
        Assert.NotNull(result.AutomaticComparison.InsufficientDataReason);
        Assert.Empty(result.AutomaticComparison.BySupplier);
    }

    [Fact]
    public async Task ExecuteAsync_WithInvalidInputs_ShouldThrowExpectedExceptions()
    {
        await Assert.ThrowsAsync<InvalidDateRangeException>(() =>
            CreateUseCase().ExecuteAsync(new ExpenseAnalysisQueryRequest
            {
                StartDate = new DateOnly(2026, 12, 20),
                EndDate = new DateOnly(2026, 12, 5)
            }));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            CreateUseCase().ExecuteAsync(new ExpenseAnalysisQueryRequest
            {
                SupplierId = Guid.Empty
            }));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            CreateUseCase().ExecuteAsync(new ExpenseAnalysisQueryRequest
            {
                ComparisonMode = "meses",
                CompareMonth = "2026-15"
            }));
    }
}
