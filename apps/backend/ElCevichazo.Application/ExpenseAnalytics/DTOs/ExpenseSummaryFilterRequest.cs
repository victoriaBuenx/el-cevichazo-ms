using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.ExpenseAnalytics.DTOs;

public class ExpenseSummaryFilterRequest
{
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public Guid? SupplierId { get; set; }
    public bool WithoutSupplier { get; set; }
    public ExpenseType? Category { get; set; }
    public ExpensePeriodGrouping GroupBy { get; set; } = ExpensePeriodGrouping.Month;
}
