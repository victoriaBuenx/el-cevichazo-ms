using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Domain.Entities;

public class RecurringExpense
{
    public Guid Id { get; set; }

    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [Column(TypeName = "decimal(18,2)")]
    public decimal EstimatedAmount { get; set; }

    [Required]
    public PaymentFrequency PaymentFrequency { get; set; }

    [Required]
    public DateOnly StartDate { get; set; }

    [Required]
    public DateOnly NextDueDate { get; set; }

    public Guid? SupplierId { get; set; }

    public Supplier? Supplier { get; set; }

    public Guid? ServiceId { get; set; }

    public Service? Service { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
