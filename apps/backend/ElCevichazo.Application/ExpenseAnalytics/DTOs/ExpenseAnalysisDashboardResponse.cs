using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.ExpenseAnalytics.DTOs;

public class ExpenseAnalysisDashboardResponse
{
    public bool HasAnyRegisteredExpenses { get; set; }
    public ExpensePeriodGrouping EffectiveGroupBy { get; set; }
    public DateOnly? AppliedStartDate { get; set; }
    public DateOnly? AppliedEndDate { get; set; }
    public ExpenseAnalysisIndicatorsDto Indicators { get; set; } = new();
    public List<OperationalExpensePeriodPointDto> ByPeriod { get; set; } = new();
    public List<ExpenseClassificationSliceDto> ByPaymentMethod { get; set; } = new();
    public List<ExpenseClassificationSliceDto> ByPaymentStatus { get; set; } = new();
    public List<OperationalSupplierExpenseDto> BySupplier { get; set; } = new();
    public List<AvailableExpenseMonthDto> AvailableMonths { get; set; } = new();
    public ExpensePeriodComparisonDto AutomaticComparison { get; set; } = new();
    public ExpensePeriodComparisonDto ActiveComparison { get; set; } = new();
}

public class ExpenseAnalysisIndicatorsDto
{
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal PendingAmount { get; set; }
    public int TotalCount { get; set; }
    public int PaidCount { get; set; }
    public int PendingCount { get; set; }
    public decimal AverageAmount { get; set; }
    public decimal MaxAmount { get; set; }
    public decimal MinAmount { get; set; }
    public int ActiveSuppliersCount { get; set; }
    public TopExpenseSupplierDto? TopSupplier { get; set; }
}

public class TopExpenseSupplierDto
{
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public int Count { get; set; }
    public decimal Percentage { get; set; }
}

public class OperationalExpensePeriodPointDto
{
    public string PeriodKey { get; set; } = string.Empty;
    public string PeriodLabel { get; set; } = string.Empty;
    public string ShortLabel { get; set; } = string.Empty;
    public DateOnly PeriodStart { get; set; }
    public DateOnly PeriodEnd { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal PendingAmount { get; set; }
    public int Count { get; set; }
    public decimal Percentage { get; set; }
    public decimal? PreviousBucketVariationPct { get; set; }
}

public class ExpenseClassificationSliceDto
{
    public string Id { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public int Count { get; set; }
    public decimal AverageAmount { get; set; }
    public decimal Percentage { get; set; }
}

public class OperationalSupplierExpenseDto
{
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal PendingAmount { get; set; }
    public int Count { get; set; }
    public decimal AverageAmount { get; set; }
    public decimal Percentage { get; set; }
    public decimal ProportionOfLeader { get; set; }
}

public class AvailableExpenseMonthDto
{
    public string Key { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public int Count { get; set; }
    public decimal TotalAmount { get; set; }
}

public class ComparisonWindowSummaryDto
{
    public string Label { get; set; } = string.Empty;
    public string RangeText { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public decimal TotalAmount { get; set; }
    public int Count { get; set; }
    public decimal AverageAmount { get; set; }
}

public class ExpenseVariationItemDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public decimal CurrentAmount { get; set; }
    public int CurrentCount { get; set; }
    public decimal ReferenceAmount { get; set; }
    public int ReferenceCount { get; set; }
    public decimal AmountDifference { get; set; }
    public decimal? VariationPct { get; set; }
    public string VariationStatus { get; set; } = "sin_cambio";
}

public class ExpensePeriodComparisonDto
{
    public bool HasSufficientData { get; set; }
    public string? InsufficientDataReason { get; set; }
    public ComparisonWindowSummaryDto? CurrentWindow { get; set; }
    public ComparisonWindowSummaryDto? ReferenceWindow { get; set; }
    public decimal TotalDifference { get; set; }
    public decimal? TotalVariationPct { get; set; }
    public int CountDifference { get; set; }
    public decimal? CountVariationPct { get; set; }
    public decimal AverageDifference { get; set; }
    public decimal? AverageVariationPct { get; set; }
    public List<ExpenseVariationItemDto> ByPaymentMethod { get; set; } = new();
    public List<ExpenseVariationItemDto> ByPaymentStatus { get; set; } = new();
    public List<ExpenseVariationItemDto> BySupplier { get; set; } = new();
}
