using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.ExpenseHistory.DTOs;

public class ExpenseHistoryItemResponse
{
    public string Id { get; set; } = string.Empty;
    public Guid SourceId { get; set; }
    public ExpenseType ExpenseType { get; set; }
    public DateOnly Date { get; set; }
    public string DateLabel { get; set; } = string.Empty;

    public Guid? SupplierId { get; set; }
    public string? SupplierName { get; set; }

    public string Concept { get; set; } = string.Empty;
    public string? SecondaryDetail { get; set; }
    public string? AssociatedServiceName { get; set; }

    public decimal? Amount { get; set; }
    public PaymentMethod? PaymentMethod { get; set; }
    public PaymentStatus? PaymentStatus { get; set; }

    public bool? IsActive { get; set; }
    public PaymentFrequency? PaymentFrequency { get; set; }
    public DateOnly? NextDueDate { get; set; }

    public string? RegisteredBy { get; set; }

    public string? VoucherUrl { get; set; }
    public string? VoucherOriginalName { get; set; }
    public string? TransferVoucherUrl { get; set; }
    public string? TransferVoucherOriginalName { get; set; }

    public DateTime CreatedAt { get; set; }
}
