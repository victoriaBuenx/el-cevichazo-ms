using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.Dashboard.DTOs;

public class DashboardSummaryResponse
{
    public DashboardMainIndicatorsDto Indicators { get; set; } = new();
    public List<DashboardMonthlyTrendPointDto> MonthlyExpenseTrend { get; set; } = new();
    public DashboardAttentionSummaryDto Attention { get; set; } = new();
}

public class DashboardMainIndicatorsDto
{
    public string CurrentPeriodLabel { get; set; } = string.Empty;
    public DateOnly CurrentMonthStartDate { get; set; }
    public DateOnly CurrentMonthEndDate { get; set; }
    public decimal CurrentMonthExpenseAmount { get; set; }
    public decimal CurrentMonthPaidAmount { get; set; }
    public decimal CurrentMonthPendingAmount { get; set; }
    public int CurrentMonthRegisteredTicketsCount { get; set; }
    public int PendingPaymentsCount { get; set; }
    public decimal PendingPaymentsAmount { get; set; }
}

public class DashboardMonthlyTrendPointDto
{
    public string PeriodKey { get; set; } = string.Empty;
    public string PeriodLabel { get; set; } = string.Empty;
    public string ShortLabel { get; set; } = string.Empty;
    public DateOnly MonthStart { get; set; }
    public DateOnly MonthEnd { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal PendingAmount { get; set; }
    public int TicketsCount { get; set; }
}

public class DashboardAttentionSummaryDto
{
    public bool RequiresAttention { get; set; }
    public int TotalAttentionItemsCount { get; set; }
    public List<DashboardPendingPaymentItemDto> PendingPayments { get; set; } = new();
    public List<DashboardUpcomingServiceItemDto> UpcomingServices { get; set; } = new();
    public List<DashboardUpcomingRecurringExpenseItemDto> UpcomingRecurringExpenses { get; set; } = new();
}

public class DashboardPendingPaymentItemDto
{
    public Guid TicketId { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateOnly ExpenseDate { get; set; }
    public PaymentMethod PaymentMethod { get; set; }
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
}

public class DashboardUpcomingServiceItemDto
{
    public Guid ServiceId { get; set; }
    public string Name { get; set; } = string.Empty;
    public Guid? SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public decimal? Amount { get; set; }
    public PaymentFrequency PaymentFrequency { get; set; }
    public DateOnly NextDueDate { get; set; }
    public int DaysUntilDue { get; set; }
    public bool IsOverdue { get; set; }
}

public class DashboardUpcomingRecurringExpenseItemDto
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
    public int DaysUntilDue { get; set; }
    public bool IsOverdue { get; set; }
}
