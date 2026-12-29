using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.ExpenseAnalytics.DTOs;

public class ExpenseTicketAnalyticsFilter
{
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public Guid? SupplierId { get; set; }
    public PaymentMethod? PaymentMethod { get; set; }
    public PaymentStatus? PaymentStatus { get; set; }
}

public class ExpenseMonthAggregate
{
    public int Year { get; set; }
    public int Month { get; set; }
    public int Count { get; set; }
    public decimal TotalAmount { get; set; }
}

public class ExpenseTicketAnalyticsRow
{
    public Guid Id { get; set; }
    public DateTime ExpenseDate { get; set; }
    public decimal Amount { get; set; }
    public PaymentMethod PaymentMethod { get; set; }
    public PaymentStatus PaymentStatus { get; set; }
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
}
