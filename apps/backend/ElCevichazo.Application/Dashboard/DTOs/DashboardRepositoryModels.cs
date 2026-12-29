using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.Dashboard.DTOs;

public class CurrentMonthTicketMetricsRecord
{
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal PendingAmount { get; set; }
    public int RegisteredTicketsCount { get; set; }
}

public class DashboardTrendTicketRecord
{
    public DateTime ExpenseDate { get; set; }
    public decimal Amount { get; set; }
    public PaymentStatus PaymentStatus { get; set; }
}

public class DashboardPendingTicketRecord
{
    public Guid TicketId { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateTime ExpenseDate { get; set; }
    public PaymentMethod PaymentMethod { get; set; }
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
}

public class DashboardScheduledServiceRecord
{
    public Guid ServiceId { get; set; }
    public string Name { get; set; } = string.Empty;
    public Guid? SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public decimal? Amount { get; set; }
    public PaymentFrequency PaymentFrequency { get; set; }
    public DateOnly NextDueDate { get; set; }
    public bool ReminderEnabled { get; set; }
    public int? ReminderDaysBefore { get; set; }
}

public class DashboardScheduledRecurringExpenseRecord
{
    public Guid RecurringExpenseId { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal EstimatedAmount { get; set; }
    public PaymentFrequency PaymentFrequency { get; set; }
    public DateOnly NextDueDate { get; set; }
    public Guid? SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public Guid? ServiceId { get; set; }
    public string? ServiceName { get; set; }
}
