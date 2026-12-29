using System.Globalization;
using ElCevichazo.Application.Dashboard.DTOs;
using ElCevichazo.Application.Dashboard.Interfaces;
using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.Dashboard.UseCases;

public class GetDashboardSummaryUseCase
{
    private const int MinTrendMonths = 1;
    private const int MaxTrendMonths = 24;
    private const int MinUpcomingDays = 0;
    private const int MaxUpcomingDays = 90;

    private static readonly string[] MonthNames =
    {
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    };

    private static readonly string[] ShortMonthNames =
    {
        "Ene", "Feb", "Mar", "Abr", "May", "Jun",
        "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"
    };

    private readonly IDashboardRepository _dashboardRepository;

    public GetDashboardSummaryUseCase(IDashboardRepository dashboardRepository)
    {
        _dashboardRepository = dashboardRepository;
    }

    public async Task<DashboardSummaryResponse> ExecuteAsync(
        DashboardQueryRequest? request = null,
        DateOnly? referenceToday = null)
    {
        var query = ValidateRequest(request ?? new DashboardQueryRequest());
        var today = referenceToday ?? DateOnly.FromDateTime(DateTime.UtcNow.AddHours(-6));

        var currentMonthStart = new DateOnly(today.Year, today.Month, 1);
        var currentMonthEnd = currentMonthStart.AddMonths(1).AddDays(-1);
        var trendRangeStart = currentMonthStart.AddMonths(-(query.TrendMonths - 1));
        var maxUpcomingDueDate = today.AddDays(query.UpcomingDays);

        var currentMonthMetrics = await _dashboardRepository.GetCurrentMonthTicketMetricsAsync(
            currentMonthStart,
            currentMonthEnd);
        var trendTickets = await _dashboardRepository.GetTicketsForTrendRangeAsync(
            trendRangeStart,
            currentMonthEnd);
        var pendingTickets = await _dashboardRepository.GetPendingPaymentTicketsAsync();
        var activeServices = await _dashboardRepository.GetActiveScheduledServicesAsync();
        var upcomingRecurringRecords = await _dashboardRepository.GetUpcomingActiveRecurringExpensesAsync(
            maxUpcomingDueDate);

        var pendingPayments = BuildPendingPaymentItems(pendingTickets);
        var upcomingServices = BuildUpcomingServiceItems(activeServices, today, query.UpcomingDays);
        var upcomingRecurringExpenses = BuildUpcomingRecurringExpenseItems(upcomingRecurringRecords, today);
        var totalAttentionCount = pendingPayments.Count + upcomingServices.Count + upcomingRecurringExpenses.Count;

        return new DashboardSummaryResponse
        {
            Indicators = new DashboardMainIndicatorsDto
            {
                CurrentPeriodLabel = FormatMonthLabel(today.Year, today.Month),
                CurrentMonthStartDate = currentMonthStart,
                CurrentMonthEndDate = currentMonthEnd,
                CurrentMonthExpenseAmount = currentMonthMetrics.TotalAmount,
                CurrentMonthPaidAmount = currentMonthMetrics.PaidAmount,
                CurrentMonthPendingAmount = currentMonthMetrics.PendingAmount,
                CurrentMonthRegisteredTicketsCount = currentMonthMetrics.RegisteredTicketsCount,
                PendingPaymentsCount = pendingPayments.Count,
                PendingPaymentsAmount = pendingPayments.Sum(item => item.Amount)
            },
            MonthlyExpenseTrend = BuildMonthlyExpenseTrend(
                trendTickets,
                trendRangeStart,
                currentMonthStart),
            Attention = new DashboardAttentionSummaryDto
            {
                RequiresAttention = totalAttentionCount > 0,
                TotalAttentionItemsCount = totalAttentionCount,
                PendingPayments = pendingPayments,
                UpcomingServices = upcomingServices,
                UpcomingRecurringExpenses = upcomingRecurringExpenses
            }
        };
    }

    private static DashboardQueryRequest ValidateRequest(DashboardQueryRequest request)
    {
        if (request.TrendMonths < MinTrendMonths || request.TrendMonths > MaxTrendMonths)
        {
            throw new ArgumentException(
                $"La cantidad de meses de tendencia debe estar entre {MinTrendMonths} y {MaxTrendMonths}.");
        }

        if (request.UpcomingDays < MinUpcomingDays || request.UpcomingDays > MaxUpcomingDays)
        {
            throw new ArgumentException(
                $"La ventana de días próximos a vencer debe estar entre {MinUpcomingDays} y {MaxUpcomingDays}.");
        }

        return request;
    }

    private static List<DashboardMonthlyTrendPointDto> BuildMonthlyExpenseTrend(
        List<DashboardTrendTicketRecord> tickets,
        DateOnly firstMonthStart,
        DateOnly lastMonthStart)
    {
        if (tickets.Count == 0)
        {
            return new List<DashboardMonthlyTrendPointDto>();
        }

        var bucketsByMonthKey = new Dictionary<string, DashboardMonthlyTrendPointDto>();
        var cursor = firstMonthStart;

        while (cursor <= lastMonthStart)
        {
            var key = FormatMonthKey(cursor.Year, cursor.Month);
            bucketsByMonthKey[key] = CreateEmptyMonthPoint(cursor.Year, cursor.Month);
            cursor = cursor.AddMonths(1);
        }

        foreach (var ticket in tickets)
        {
            var expenseDate = ExtractUtcDate(ticket.ExpenseDate);
            var key = FormatMonthKey(expenseDate.Year, expenseDate.Month);

            if (!bucketsByMonthKey.TryGetValue(key, out var bucket))
            {
                bucket = CreateEmptyMonthPoint(expenseDate.Year, expenseDate.Month);
                bucketsByMonthKey[key] = bucket;
            }

            bucket.TotalAmount += ticket.Amount;
            bucket.TicketsCount++;

            if (ticket.PaymentStatus == PaymentStatus.Paid)
            {
                bucket.PaidAmount += ticket.Amount;
            }
            else
            {
                bucket.PendingAmount += ticket.Amount;
            }
        }

        return bucketsByMonthKey.Values
            .OrderBy(point => point.MonthStart)
            .ToList();
    }

    private static List<DashboardPendingPaymentItemDto> BuildPendingPaymentItems(
        List<DashboardPendingTicketRecord> pendingTickets)
    {
        return pendingTickets
            .Select(ticket => new DashboardPendingPaymentItemDto
            {
                TicketId = ticket.TicketId,
                Description = ticket.Description,
                Amount = ticket.Amount,
                ExpenseDate = ExtractUtcDate(ticket.ExpenseDate),
                PaymentMethod = ticket.PaymentMethod,
                SupplierId = ticket.SupplierId,
                SupplierName = string.IsNullOrWhiteSpace(ticket.SupplierName)
                    ? "Proveedor"
                    : ticket.SupplierName
            })
            .OrderBy(item => item.ExpenseDate)
            .ThenByDescending(item => item.Amount)
            .ToList();
    }

    private static List<DashboardUpcomingServiceItemDto> BuildUpcomingServiceItems(
        List<DashboardScheduledServiceRecord> activeServices,
        DateOnly today,
        int defaultUpcomingDays)
    {
        var upcomingItems = new List<DashboardUpcomingServiceItemDto>();

        foreach (var service in activeServices)
        {
            var daysUntilDue = service.NextDueDate.DayNumber - today.DayNumber;
            var alertThresholdDays = service.ReminderEnabled && service.ReminderDaysBefore.HasValue
                ? service.ReminderDaysBefore.Value
                : defaultUpcomingDays;

            if (daysUntilDue > alertThresholdDays)
            {
                continue;
            }

            upcomingItems.Add(new DashboardUpcomingServiceItemDto
            {
                ServiceId = service.ServiceId,
                Name = service.Name,
                SupplierId = service.SupplierId,
                SupplierName = service.SupplierName,
                Amount = service.Amount,
                PaymentFrequency = service.PaymentFrequency,
                NextDueDate = service.NextDueDate,
                DaysUntilDue = daysUntilDue,
                IsOverdue = daysUntilDue < 0
            });
        }

        return upcomingItems
            .OrderBy(item => item.NextDueDate)
            .ThenBy(item => item.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static List<DashboardUpcomingRecurringExpenseItemDto> BuildUpcomingRecurringExpenseItems(
        List<DashboardScheduledRecurringExpenseRecord> upcomingRecurringRecords,
        DateOnly today)
    {
        return upcomingRecurringRecords
            .Select(record =>
            {
                var daysUntilDue = record.NextDueDate.DayNumber - today.DayNumber;
                return new DashboardUpcomingRecurringExpenseItemDto
                {
                    RecurringExpenseId = record.RecurringExpenseId,
                    Name = record.Name,
                    EstimatedAmount = record.EstimatedAmount,
                    PaymentFrequency = record.PaymentFrequency,
                    NextDueDate = record.NextDueDate,
                    SupplierId = record.SupplierId,
                    SupplierName = record.SupplierName,
                    ServiceId = record.ServiceId,
                    ServiceName = record.ServiceName,
                    DaysUntilDue = daysUntilDue,
                    IsOverdue = daysUntilDue < 0
                };
            })
            .OrderBy(item => item.NextDueDate)
            .ThenBy(item => item.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static DashboardMonthlyTrendPointDto CreateEmptyMonthPoint(int year, int month)
    {
        var monthStart = new DateOnly(year, month, 1);
        var monthEnd = monthStart.AddMonths(1).AddDays(-1);
        var yearSuffix = (year % 100).ToString("D2", CultureInfo.InvariantCulture);

        return new DashboardMonthlyTrendPointDto
        {
            PeriodKey = FormatMonthKey(year, month),
            PeriodLabel = FormatMonthLabel(year, month),
            ShortLabel = $"{ShortMonthNames[month - 1]} {yearSuffix}",
            MonthStart = monthStart,
            MonthEnd = monthEnd,
            TotalAmount = 0m,
            PaidAmount = 0m,
            PendingAmount = 0m,
            TicketsCount = 0
        };
    }

    private static DateOnly ExtractUtcDate(DateTime dateTime)
    {
        var normalized = dateTime.Kind == DateTimeKind.Local
            ? dateTime.ToUniversalTime()
            : dateTime;
        return DateOnly.FromDateTime(normalized);
    }

    private static string FormatMonthKey(int year, int month)
    {
        return $"{year:D4}-{month:D2}";
    }

    private static string FormatMonthLabel(int year, int month)
    {
        return $"{MonthNames[month - 1]} {year:D4}";
    }
}
