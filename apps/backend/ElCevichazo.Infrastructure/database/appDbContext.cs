using ElCevichazo.Domain.Entities;
using ElCevichazo.Domain.Enums;
using Microsoft.EntityFrameworkCore;
namespace ElCevichazo.Infrastructure.Database;
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) 
        : base(options)
    {
    }

    public DbSet<User> Users {get; set;} = null!;
    public DbSet<RefreshToken> RefreshTokens {get; set;} = null!;
    public DbSet<Supplier> Suppliers {get; set;} = null!;
    public DbSet<ExpenseTicket> ExpenseTickets { get; set; } = null!;
    public DbSet<Service> Services { get; set; } = null!;
    public DbSet<RecurringExpense> RecurringExpenses { get; set; } = null!;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();

        modelBuilder.Entity<ExpenseTicket>(entity =>
        {
            entity.Property(e => e.Amount)
                .HasPrecision(18, 2);

            entity.HasOne(e => e.Supplier)
                .WithMany(s => s.ExpenseTickets)
                .HasForeignKey(e => e.SupplierId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.RegisteredByUser)
                .WithMany(u => u.RegisteredExpenseTickets)
                .HasForeignKey(e => e.RegisteredByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Service>(entity =>
        {
            entity.Property(e => e.Amount)
                .HasPrecision(18, 2);

            entity.Property(e => e.PaymentFrequency)
                .HasConversion<int>();

            entity.HasOne(e => e.Supplier)
                .WithMany(s => s.RestaurantServices)
                .HasForeignKey(e => e.SupplierId)
                .OnDelete(DeleteBehavior.SetNull)
                .IsRequired(false);
        });

        modelBuilder.Entity<RecurringExpense>(entity =>
        {
            entity.HasKey(e => e.Id);

            entity.Property(e => e.Name)
                .IsRequired()
                .HasMaxLength(150);

            entity.Property(e => e.EstimatedAmount)
                .IsRequired()
                .HasPrecision(18, 2);

            entity.Property(e => e.PaymentFrequency)
                .IsRequired()
                .HasConversion<int>();

            entity.Property(e => e.StartDate)
                .IsRequired();

            entity.Property(e => e.NextDueDate)
                .IsRequired();

            entity.Property(e => e.IsActive)
                .IsRequired();

            entity.Property(e => e.CreatedAt)
                .IsRequired();

            entity.Property(e => e.UpdatedAt)
                .IsRequired();

            entity.HasIndex(e => e.NextDueDate);

            entity.HasOne(e => e.Supplier)
                .WithMany(s => s.RecurringExpenses)
                .HasForeignKey(e => e.SupplierId)
                .OnDelete(DeleteBehavior.SetNull)
                .IsRequired(false);

            entity.HasOne(e => e.Service)
                .WithMany(s => s.RecurringExpenses)
                .HasForeignKey(e => e.ServiceId)
                .OnDelete(DeleteBehavior.SetNull)
                .IsRequired(false);
        });
    }
}