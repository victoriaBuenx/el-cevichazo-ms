using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.ExpenseAnalytics.DTOs;

public class ExpenseAnalysisQueryRequest
{
    public string? Preset { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public Guid? SupplierId { get; set; }
    public PaymentMethod? PaymentMethod { get; set; }
    public PaymentStatus? PaymentStatus { get; set; }
    public ExpensePeriodGrouping? GroupBy { get; set; }
    public string? ComparisonMode { get; set; }
    public string? CompareMonth { get; set; }
    public string? ReferenceMonth { get; set; }
}
