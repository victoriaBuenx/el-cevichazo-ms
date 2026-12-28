using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.ExpenseAnalytics.DTOs;

public class ExpenseSummaryResponse
{
    public decimal TotalAmount { get; set; }
    public int TotalCount { get; set; }
    public decimal AverageAmount { get; set; }
    public ExpensePeriodGrouping GroupBy { get; set; }
    public List<ExpenseByPeriodDto> ByPeriod { get; set; } = new();
    public List<ExpenseBySupplierDto> BySupplier { get; set; } = new();
    public List<ExpenseByCategoryDto> ByCategory { get; set; } = new();
}

public class ExpenseByPeriodDto
{
    public string PeriodKey { get; set; } = string.Empty;
    public string PeriodLabel { get; set; } = string.Empty;
    public DateOnly PeriodStart { get; set; }
    public DateOnly PeriodEnd { get; set; }
    public decimal TotalAmount { get; set; }
    public int Count { get; set; }
    public decimal Percentage { get; set; }
}

public class ExpenseBySupplierDto
{
    public Guid? SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public int Count { get; set; }
    public decimal Percentage { get; set; }
}

public class ExpenseByCategoryDto
{
    public ExpenseType Category { get; set; }
    public string CategoryLabel { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public int Count { get; set; }
    public decimal Percentage { get; set; }
}
