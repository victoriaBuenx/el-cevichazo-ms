using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.RecurringExpenses.DTOs;

public class RecurringExpenseResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal EstimatedAmount { get; set; }
    public PaymentFrequency PaymentFrequency { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly NextDueDate { get; set; }
    public Guid? SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public Guid? ServiceId { get; set; }
    public string? ServiceName { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
