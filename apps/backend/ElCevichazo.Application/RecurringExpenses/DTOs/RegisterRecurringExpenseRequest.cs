using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.RecurringExpenses.DTOs;

public class RegisterRecurringExpenseRequest
{
    public string Name { get; set; } = string.Empty;
    public decimal EstimatedAmount { get; set; }
    public PaymentFrequency PaymentFrequency { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly NextDueDate { get; set; }
    public Guid? SupplierId { get; set; }
    public Guid? ServiceId { get; set; }
}
