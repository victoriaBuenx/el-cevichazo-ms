using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.ExpenseHistory.DTOs;

public class ExpenseHistoryFilterRequest
{
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public Guid? SupplierId { get; set; }
    public bool WithoutSupplier { get; set; }
    public ExpenseType? Type { get; set; }
    public string? Search { get; set; }
}
