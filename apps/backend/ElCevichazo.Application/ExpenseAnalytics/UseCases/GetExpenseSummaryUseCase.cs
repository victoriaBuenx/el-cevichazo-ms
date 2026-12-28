using System.Globalization;
using ElCevichazo.Application.ExpenseAnalytics.DTOs;
using ElCevichazo.Application.ExpenseHistory.DTOs;
using ElCevichazo.Application.ExpenseHistory.Exceptions;
using ElCevichazo.Application.ExpenseHistory.Interfaces;
using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.ExpenseAnalytics.UseCases;

public class GetExpenseSummaryUseCase
{
    private const string NoSupplierLabel = "Sin proveedor asociado";

    private static readonly string[] MonthNames =
    {
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    };

    private static readonly string[] ShortMonthNames =
    {
        "ene", "feb", "mar", "abr", "may", "jun",
        "jul", "ago", "sep", "oct", "nov", "dic"
    };

    private readonly IExpenseHistoryRepository _expenseHistoryRepository;

    public GetExpenseSummaryUseCase(IExpenseHistoryRepository expenseHistoryRepository)
    {
        _expenseHistoryRepository = expenseHistoryRepository;
    }

    public async Task<ExpenseSummaryResponse> ExecuteAsync(ExpenseSummaryFilterRequest? request)
    {
        var filter = ValidateAndNormalize(request ?? new ExpenseSummaryFilterRequest());

        var historyFilter = new ExpenseHistoryFilterRequest
        {
            StartDate = filter.StartDate,
            EndDate = filter.EndDate,
            SupplierId = filter.SupplierId,
            WithoutSupplier = filter.WithoutSupplier,
            Type = filter.Category
        };

        var entries = new List<ExpenseEntry>();

        if (ShouldInclude(filter.Category, ExpenseType.Ticket))
        {
            var tickets = await _expenseHistoryRepository.GetTicketsAsync(historyFilter);
            entries.AddRange(tickets.Select(t => new ExpenseEntry(
                ExpenseType.Ticket,
                DateOnly.FromDateTime(t.ExpenseDate),
                t.SupplierId,
                string.IsNullOrWhiteSpace(t.Supplier?.Name) ? NoSupplierLabel : t.Supplier.Name,
                t.Amount)));
        }

        if (ShouldInclude(filter.Category, ExpenseType.Service))
        {
            var services = await _expenseHistoryRepository.GetServicesAsync(historyFilter);
            entries.AddRange(services.Select(s => new ExpenseEntry(
                ExpenseType.Service,
                s.NextDueDate ?? DateOnly.FromDateTime(s.CreatedAt),
                s.SupplierId,
                s.SupplierId.HasValue && !string.IsNullOrWhiteSpace(s.Supplier?.Name)
                    ? s.Supplier.Name
                    : NoSupplierLabel,
                s.Amount ?? 0m)));
        }

        if (ShouldInclude(filter.Category, ExpenseType.Recurring))
        {
            var recurringExpenses = await _expenseHistoryRepository.GetRecurringExpensesAsync(historyFilter);
            entries.AddRange(recurringExpenses.Select(r => new ExpenseEntry(
                ExpenseType.Recurring,
                r.StartDate,
                r.SupplierId,
                r.SupplierId.HasValue && !string.IsNullOrWhiteSpace(r.Supplier?.Name)
                    ? r.Supplier.Name
                    : NoSupplierLabel,
                r.EstimatedAmount)));
        }

        var totalAmount = entries.Sum(e => e.Amount);
        var totalCount = entries.Count;
        var averageAmount = totalCount > 0
            ? Math.Round(totalAmount / totalCount, 2, MidpointRounding.AwayFromZero)
            : 0m;

        return new ExpenseSummaryResponse
        {
            TotalAmount = totalAmount,
            TotalCount = totalCount,
            AverageAmount = averageAmount,
            GroupBy = filter.GroupBy,
            ByPeriod = GroupByPeriod(entries, filter.GroupBy, totalAmount),
            BySupplier = GroupBySupplier(entries, totalAmount),
            ByCategory = GroupByCategory(entries, totalAmount)
        };
    }

    private static ExpenseSummaryFilterRequest ValidateAndNormalize(ExpenseSummaryFilterRequest request)
    {
        if (request.StartDate.HasValue && request.EndDate.HasValue && request.StartDate > request.EndDate)
        {
            throw new InvalidDateRangeException();
        }

        if (request.SupplierId.HasValue && request.WithoutSupplier)
        {
            throw new ArgumentException("No se puede filtrar por un proveedor y por 'sin proveedor' al mismo tiempo.");
        }

        if (request.SupplierId == Guid.Empty)
        {
            throw new ArgumentException("El identificador del proveedor no es válido.");
        }

        if (request.Category.HasValue && !Enum.IsDefined(request.Category.Value))
        {
            throw new ArgumentException("La categoría de gasto no es válida.");
        }

        if (!Enum.IsDefined(request.GroupBy))
        {
            throw new ArgumentException("El tipo de agrupación por periodo no es válido.");
        }

        return request;
    }

    private static bool ShouldInclude(ExpenseType? selectedCategory, ExpenseType category)
    {
        return !selectedCategory.HasValue || selectedCategory.Value == category;
    }

    private static List<ExpenseByPeriodDto> GroupByPeriod(
        List<ExpenseEntry> entries,
        ExpensePeriodGrouping groupBy,
        decimal totalAmount)
    {
        return entries
            .GroupBy(e => GetPeriodBucket(e.Date, groupBy))
            .OrderBy(g => g.Key.PeriodStart)
            .Select(g =>
            {
                var amount = g.Sum(e => e.Amount);
                return new ExpenseByPeriodDto
                {
                    PeriodKey = g.Key.PeriodKey,
                    PeriodLabel = g.Key.PeriodLabel,
                    PeriodStart = g.Key.PeriodStart,
                    PeriodEnd = g.Key.PeriodEnd,
                    TotalAmount = amount,
                    Count = g.Count(),
                    Percentage = CalculatePercentage(amount, totalAmount)
                };
            })
            .ToList();
    }

    private static List<ExpenseBySupplierDto> GroupBySupplier(
        List<ExpenseEntry> entries,
        decimal totalAmount)
    {
        return entries
            .GroupBy(e => e.SupplierId)
            .Select(g =>
            {
                var amount = g.Sum(e => e.Amount);
                var supplierName = g.Key.HasValue
                    ? g.Select(e => e.SupplierName).FirstOrDefault(n => n != NoSupplierLabel) ?? NoSupplierLabel
                    : NoSupplierLabel;

                return new ExpenseBySupplierDto
                {
                    SupplierId = g.Key,
                    SupplierName = supplierName,
                    TotalAmount = amount,
                    Count = g.Count(),
                    Percentage = CalculatePercentage(amount, totalAmount)
                };
            })
            .OrderByDescending(s => s.TotalAmount)
            .ThenBy(s => s.SupplierName, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static List<ExpenseByCategoryDto> GroupByCategory(
        List<ExpenseEntry> entries,
        decimal totalAmount)
    {
        return entries
            .GroupBy(e => e.Category)
            .Select(g =>
            {
                var amount = g.Sum(e => e.Amount);
                return new ExpenseByCategoryDto
                {
                    Category = g.Key,
                    CategoryLabel = GetCategoryLabel(g.Key),
                    TotalAmount = amount,
                    Count = g.Count(),
                    Percentage = CalculatePercentage(amount, totalAmount)
                };
            })
            .OrderByDescending(c => c.TotalAmount)
            .ThenBy(c => c.Category)
            .ToList();
    }

    private static PeriodBucket GetPeriodBucket(DateOnly date, ExpensePeriodGrouping groupBy)
    {
        switch (groupBy)
        {
            case ExpensePeriodGrouping.Day:
                return new PeriodBucket(
                    date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                    $"{date.Day:D2} {ShortMonthNames[date.Month - 1]} {date.Year}",
                    date,
                    date);

            case ExpensePeriodGrouping.Week:
            {
                var dateTime = date.ToDateTime(TimeOnly.MinValue);
                var isoYear = ISOWeek.GetYear(dateTime);
                var isoWeek = ISOWeek.GetWeekOfYear(dateTime);
                var weekStart = DateOnly.FromDateTime(ISOWeek.ToDateTime(isoYear, isoWeek, DayOfWeek.Monday));
                var weekEnd = weekStart.AddDays(6);

                return new PeriodBucket(
                    $"{isoYear:D4}-W{isoWeek:D2}",
                    $"Sem {isoWeek:D2} ({weekStart.Day:D2} {ShortMonthNames[weekStart.Month - 1]} - {weekEnd.Day:D2} {ShortMonthNames[weekEnd.Month - 1]})",
                    weekStart,
                    weekEnd);
            }

            case ExpensePeriodGrouping.Year:
                return new PeriodBucket(
                    $"{date.Year:D4}",
                    $"{date.Year:D4}",
                    new DateOnly(date.Year, 1, 1),
                    new DateOnly(date.Year, 12, 31));

            case ExpensePeriodGrouping.Month:
            default:
            {
                var monthStart = new DateOnly(date.Year, date.Month, 1);
                var monthEnd = monthStart.AddMonths(1).AddDays(-1);
                return new PeriodBucket(
                    $"{date.Year:D4}-{date.Month:D2}",
                    $"{MonthNames[date.Month - 1]} {date.Year}",
                    monthStart,
                    monthEnd);
            }
        }
    }

    private static string GetCategoryLabel(ExpenseType category)
    {
        return category switch
        {
            ExpenseType.Ticket => "Ticket",
            ExpenseType.Service => "Servicio",
            ExpenseType.Recurring => "Gasto recurrente",
            _ => category.ToString()
        };
    }

    private static decimal CalculatePercentage(decimal part, decimal total)
    {
        if (total <= 0m)
        {
            return 0m;
        }

        return Math.Round((part / total) * 100m, 2, MidpointRounding.AwayFromZero);
    }

    private sealed record ExpenseEntry(
        ExpenseType Category,
        DateOnly Date,
        Guid? SupplierId,
        string SupplierName,
        decimal Amount);

    private readonly record struct PeriodBucket(
        string PeriodKey,
        string PeriodLabel,
        DateOnly PeriodStart,
        DateOnly PeriodEnd);
}
