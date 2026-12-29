using System.Globalization;
using System.Text.RegularExpressions;
using ElCevichazo.Application.ExpenseAnalytics.DTOs;
using ElCevichazo.Application.ExpenseAnalytics.Interfaces;
using ElCevichazo.Application.ExpenseHistory.Exceptions;
using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.ExpenseAnalytics.UseCases;

public class GetOperationalExpenseAnalysisUseCase
{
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

    private static readonly Regex MonthKeyRegex = new(@"^\d{4}-(0[1-9]|1[0-2])$", RegexOptions.Compiled);

    private readonly IExpenseAnalyticsRepository _analyticsRepository;

    public GetOperationalExpenseAnalysisUseCase(IExpenseAnalyticsRepository analyticsRepository)
    {
        _analyticsRepository = analyticsRepository;
    }

    public async Task<ExpenseAnalysisDashboardResponse> ExecuteAsync(
        ExpenseAnalysisQueryRequest? request,
        DateOnly? referenceToday = null)
    {
        var query = ValidateAndNormalize(request ?? new ExpenseAnalysisQueryRequest(), referenceToday);

        var baseFilter = new ExpenseTicketAnalyticsFilter
        {
            SupplierId = query.SupplierId,
            PaymentMethod = query.PaymentMethod,
            PaymentStatus = query.PaymentStatus
        };

        var mainFilter = new ExpenseTicketAnalyticsFilter
        {
            StartDate = query.StartDate,
            EndDate = query.EndDate,
            SupplierId = query.SupplierId,
            PaymentMethod = query.PaymentMethod,
            PaymentStatus = query.PaymentStatus
        };

        var hasAnyRegistered = await _analyticsRepository.AnyRegisteredTicketsAsync();
        var filteredTickets = await _analyticsRepository.GetFilteredTicketsAsync(mainFilter);
        var monthAggregates = await _analyticsRepository.GetAvailableMonthsAsync(baseFilter);

        var availableMonths = monthAggregates
            .OrderByDescending(m => m.Year)
            .ThenByDescending(m => m.Month)
            .Select(m =>
            {
                var key = $"{m.Year:D4}-{m.Month:D2}";
                return new AvailableExpenseMonthDto
                {
                    Key = key,
                    Label = FormatMonthKeyLabel(m.Year, m.Month),
                    Count = m.Count,
                    TotalAmount = m.TotalAmount
                };
            })
            .ToList();

        var effectiveGroupBy = ResolveEffectiveGroupBy(query.GroupBy, query.StartDate, query.EndDate, filteredTickets);

        var indicators = BuildIndicators(filteredTickets);
        var byPeriod = BuildPeriodSeries(filteredTickets, effectiveGroupBy, query.StartDate, query.EndDate);
        var byPaymentMethod = BuildPaymentMethodDistribution(filteredTickets);
        var byPaymentStatus = BuildPaymentStatusDistribution(filteredTickets);
        var bySupplier = BuildSupplierRanking(filteredTickets);

        var automaticComparison = await BuildAutomaticComparisonAsync(
            query,
            baseFilter,
            filteredTickets,
            availableMonths);

        ExpensePeriodComparisonDto activeComparison;
        if (string.Equals(query.ComparisonMode, "meses", StringComparison.OrdinalIgnoreCase))
        {
            var currentMonthKey = !string.IsNullOrWhiteSpace(query.CompareMonth)
                ? query.CompareMonth
                : availableMonths.FirstOrDefault()?.Key;

            var referenceMonthKey = !string.IsNullOrWhiteSpace(query.ReferenceMonth)
                ? query.ReferenceMonth
                : availableMonths.FirstOrDefault(m => m.Key != currentMonthKey)?.Key;

            activeComparison = await BuildMonthComparisonAsync(
                baseFilter,
                query.StartDate,
                query.EndDate,
                filteredTickets,
                currentMonthKey,
                referenceMonthKey);
        }
        else
        {
            activeComparison = automaticComparison;
        }

        return new ExpenseAnalysisDashboardResponse
        {
            HasAnyRegisteredExpenses = hasAnyRegistered,
            EffectiveGroupBy = effectiveGroupBy,
            AppliedStartDate = query.StartDate,
            AppliedEndDate = query.EndDate,
            Indicators = indicators,
            ByPeriod = byPeriod,
            ByPaymentMethod = byPaymentMethod,
            ByPaymentStatus = byPaymentStatus,
            BySupplier = bySupplier,
            AvailableMonths = availableMonths,
            AutomaticComparison = automaticComparison,
            ActiveComparison = activeComparison
        };
    }

    private static ExpenseAnalysisQueryRequest ValidateAndNormalize(
        ExpenseAnalysisQueryRequest request,
        DateOnly? referenceToday)
    {
        if (request.SupplierId == Guid.Empty)
        {
            throw new ArgumentException("El identificador del proveedor no es válido.");
        }

        if (request.PaymentMethod.HasValue && !Enum.IsDefined(request.PaymentMethod.Value))
        {
            throw new ArgumentException("El método de pago especificado no es válido.");
        }

        if (request.PaymentStatus.HasValue && !Enum.IsDefined(request.PaymentStatus.Value))
        {
            throw new ArgumentException("El estado de pago especificado no es válido.");
        }

        if (request.GroupBy.HasValue && !Enum.IsDefined(request.GroupBy.Value))
        {
            throw new ArgumentException("El criterio de agrupación temporal no es válido.");
        }

        var preset = string.IsNullOrWhiteSpace(request.Preset)
            ? "todos"
            : request.Preset.Trim().ToLowerInvariant();

        var startDate = request.StartDate;
        var endDate = request.EndDate;

        if (!startDate.HasValue && !endDate.HasValue && preset != "todos" && preset != "personalizado")
        {
            var today = referenceToday ?? DateOnly.FromDateTime(DateTime.UtcNow.AddHours(-6));
            (startDate, endDate) = ResolvePresetDates(preset, today);
        }

        if (startDate.HasValue && endDate.HasValue && startDate.Value > endDate.Value)
        {
            throw new InvalidDateRangeException();
        }

        var comparisonMode = string.Equals(request.ComparisonMode?.Trim(), "meses", StringComparison.OrdinalIgnoreCase)
            ? "meses"
            : "automatico";

        var compareMonth = string.IsNullOrWhiteSpace(request.CompareMonth)
            ? null
            : request.CompareMonth.Trim();
        var referenceMonth = string.IsNullOrWhiteSpace(request.ReferenceMonth)
            ? null
            : request.ReferenceMonth.Trim();

        if (compareMonth is not null && !MonthKeyRegex.IsMatch(compareMonth))
        {
            throw new ArgumentException("El formato del mes a comparar debe ser YYYY-MM.");
        }

        if (referenceMonth is not null && !MonthKeyRegex.IsMatch(referenceMonth))
        {
            throw new ArgumentException("El formato del mes de referencia debe ser YYYY-MM.");
        }

        return new ExpenseAnalysisQueryRequest
        {
            Preset = preset,
            StartDate = startDate,
            EndDate = endDate,
            SupplierId = request.SupplierId,
            PaymentMethod = request.PaymentMethod,
            PaymentStatus = request.PaymentStatus,
            GroupBy = request.GroupBy,
            ComparisonMode = comparisonMode,
            CompareMonth = compareMonth,
            ReferenceMonth = referenceMonth
        };
    }

    private static (DateOnly? Start, DateOnly? End) ResolvePresetDates(string preset, DateOnly today)
    {
        return preset switch
        {
            "este_mes" => (new DateOnly(today.Year, today.Month, 1), today),
            "mes_anterior" => GetPreviousCalendarMonth(today.Year, today.Month),
            "ultimos_30_dias" => (today.AddDays(-29), today),
            "ultimos_3_meses" => (new DateOnly(today.Year, today.Month, 1).AddMonths(-2), today),
            "este_anio" => (new DateOnly(today.Year, 1, 1), today),
            _ => (null, null)
        };
    }

    private static (DateOnly Start, DateOnly End) GetPreviousCalendarMonth(int year, int month)
    {
        var firstOfCurrent = new DateOnly(year, month, 1);
        var start = firstOfCurrent.AddMonths(-1);
        var end = firstOfCurrent.AddDays(-1);
        return (start, end);
    }

    private static ExpensePeriodGrouping ResolveEffectiveGroupBy(
        ExpensePeriodGrouping? requestedGroupBy,
        DateOnly? startDate,
        DateOnly? endDate,
        List<ExpenseTicketAnalyticsRow> tickets)
    {
        if (requestedGroupBy.HasValue)
        {
            return requestedGroupBy.Value;
        }

        DateOnly? minDate = startDate;
        DateOnly? maxDate = endDate;

        if (!minDate.HasValue || !maxDate.HasValue)
        {
            foreach (var ticket in tickets)
            {
                var date = GetTicketDate(ticket);
                if (!minDate.HasValue || date < minDate.Value) minDate = date;
                if (!maxDate.HasValue || date > maxDate.Value) maxDate = date;
            }
        }

        if (!minDate.HasValue || !maxDate.HasValue)
        {
            return ExpensePeriodGrouping.Month;
        }

        var inclusiveDays = InclusiveDaysBetween(minDate.Value, maxDate.Value);
        if (inclusiveDays <= 31) return ExpensePeriodGrouping.Day;
        if (inclusiveDays <= 120) return ExpensePeriodGrouping.Week;
        if (inclusiveDays <= 900) return ExpensePeriodGrouping.Month;
        return ExpensePeriodGrouping.Year;
    }

    private static ExpenseAnalysisIndicatorsDto BuildIndicators(List<ExpenseTicketAnalyticsRow> tickets)
    {
        if (tickets.Count == 0)
        {
            return new ExpenseAnalysisIndicatorsDto();
        }

        decimal totalAmount = 0m;
        decimal paidAmount = 0m;
        decimal pendingAmount = 0m;
        int paidCount = 0;
        int pendingCount = 0;
        decimal maxAmount = decimal.MinValue;
        decimal minAmount = decimal.MaxValue;

        var supplierTotals = new Dictionary<Guid, (string Name, decimal Total, int Count)>();

        foreach (var ticket in tickets)
        {
            totalAmount += ticket.Amount;

            if (ticket.PaymentStatus == PaymentStatus.Paid)
            {
                paidAmount += ticket.Amount;
                paidCount++;
            }
            else
            {
                pendingAmount += ticket.Amount;
                pendingCount++;
            }

            if (ticket.Amount > maxAmount) maxAmount = ticket.Amount;
            if (ticket.Amount < minAmount) minAmount = ticket.Amount;

            var supplierName = string.IsNullOrWhiteSpace(ticket.SupplierName)
                ? "Proveedor"
                : ticket.SupplierName;

            if (supplierTotals.TryGetValue(ticket.SupplierId, out var existing))
            {
                supplierTotals[ticket.SupplierId] = (existing.Name, existing.Total + ticket.Amount, existing.Count + 1);
            }
            else
            {
                supplierTotals[ticket.SupplierId] = (supplierName, ticket.Amount, 1);
            }
        }

        TopExpenseSupplierDto? topSupplier = null;
        foreach (var kvp in supplierTotals
                     .OrderByDescending(x => x.Value.Total)
                     .ThenBy(x => x.Value.Name, StringComparer.OrdinalIgnoreCase))
        {
            topSupplier = new TopExpenseSupplierDto
            {
                SupplierId = kvp.Key,
                SupplierName = kvp.Value.Name,
                TotalAmount = kvp.Value.Total,
                Count = kvp.Value.Count,
                Percentage = CalculatePercentage(kvp.Value.Total, totalAmount)
            };
            break;
        }

        return new ExpenseAnalysisIndicatorsDto
        {
            TotalAmount = totalAmount,
            PaidAmount = paidAmount,
            PendingAmount = pendingAmount,
            TotalCount = tickets.Count,
            PaidCount = paidCount,
            PendingCount = pendingCount,
            AverageAmount = RoundCurrency(totalAmount / tickets.Count),
            MaxAmount = maxAmount == decimal.MinValue ? 0m : maxAmount,
            MinAmount = minAmount == decimal.MaxValue ? 0m : minAmount,
            ActiveSuppliersCount = supplierTotals.Count,
            TopSupplier = topSupplier
        };
    }

    private static List<OperationalExpensePeriodPointDto> BuildPeriodSeries(
        List<ExpenseTicketAnalyticsRow> tickets,
        ExpensePeriodGrouping groupBy,
        DateOnly? filterStart,
        DateOnly? filterEnd)
    {
        if (tickets.Count == 0)
        {
            return new List<OperationalExpensePeriodPointDto>();
        }

        DateOnly? minDate = filterStart;
        DateOnly? maxDate = filterEnd;

        foreach (var ticket in tickets)
        {
            var date = GetTicketDate(ticket);
            if (!minDate.HasValue || date < minDate.Value) minDate = date;
            if (!maxDate.HasValue || date > maxDate.Value) maxDate = date;
        }

        var buckets = GenerateContinuousBuckets(minDate, maxDate, groupBy);
        var totalAmount = 0m;

        foreach (var ticket in tickets)
        {
            var date = GetTicketDate(ticket);
            var meta = CreatePeriodBucketMeta(date, groupBy);
            totalAmount += ticket.Amount;

            if (!buckets.TryGetValue(meta.Key, out var accumulator))
            {
                accumulator = new PeriodAccumulator(meta);
                buckets[meta.Key] = accumulator;
            }

            accumulator.TotalAmount += ticket.Amount;
            accumulator.Count++;
            if (ticket.PaymentStatus == PaymentStatus.Paid)
            {
                accumulator.PaidAmount += ticket.Amount;
            }
            else
            {
                accumulator.PendingAmount += ticket.Amount;
            }
        }

        var ordered = buckets.Values
            .OrderBy(b => b.Meta.PeriodStart)
            .Select(b => new OperationalExpensePeriodPointDto
            {
                PeriodKey = b.Meta.Key,
                PeriodLabel = b.Meta.Label,
                ShortLabel = b.Meta.ShortLabel,
                PeriodStart = b.Meta.PeriodStart,
                PeriodEnd = b.Meta.PeriodEnd,
                TotalAmount = b.TotalAmount,
                PaidAmount = b.PaidAmount,
                PendingAmount = b.PendingAmount,
                Count = b.Count,
                Percentage = CalculatePercentage(b.TotalAmount, totalAmount),
                PreviousBucketVariationPct = null
            })
            .ToList();

        for (var i = 1; i < ordered.Count; i++)
        {
            var prev = ordered[i - 1];
            var curr = ordered[i];
            if (prev.TotalAmount > 0m)
            {
                curr.PreviousBucketVariationPct = RoundPercentage(
                    ((curr.TotalAmount - prev.TotalAmount) / prev.TotalAmount) * 100m);
            }
        }

        return ordered;
    }

    private static Dictionary<string, PeriodAccumulator> GenerateContinuousBuckets(
        DateOnly? minDate,
        DateOnly? maxDate,
        ExpensePeriodGrouping groupBy)
    {
        var map = new Dictionary<string, PeriodAccumulator>();
        if (!minDate.HasValue || !maxDate.HasValue || minDate.Value > maxDate.Value)
        {
            return map;
        }

        var days = InclusiveDaysBetween(minDate.Value, maxDate.Value);

        if (groupBy == ExpensePeriodGrouping.Day && days <= 35)
        {
            var cursor = minDate.Value;
            while (cursor <= maxDate.Value)
            {
                var meta = CreatePeriodBucketMeta(cursor, ExpensePeriodGrouping.Day);
                map[meta.Key] = new PeriodAccumulator(meta);
                cursor = cursor.AddDays(1);
            }
        }
        else if (groupBy == ExpensePeriodGrouping.Week && days <= 140)
        {
            var cursor = CreatePeriodBucketMeta(minDate.Value, ExpensePeriodGrouping.Week).PeriodStart;
            while (cursor <= maxDate.Value)
            {
                var meta = CreatePeriodBucketMeta(cursor, ExpensePeriodGrouping.Week);
                map[meta.Key] = new PeriodAccumulator(meta);
                cursor = cursor.AddDays(7);
            }
        }
        else if (groupBy == ExpensePeriodGrouping.Month && days <= 760)
        {
            var cursor = new DateOnly(minDate.Value.Year, minDate.Value.Month, 1);
            var limit = new DateOnly(maxDate.Value.Year, maxDate.Value.Month, 1);
            while (cursor <= limit)
            {
                var meta = CreatePeriodBucketMeta(cursor, ExpensePeriodGrouping.Month);
                map[meta.Key] = new PeriodAccumulator(meta);
                cursor = cursor.AddMonths(1);
            }
        }

        return map;
    }

    private static List<ExpenseClassificationSliceDto> BuildPaymentMethodDistribution(List<ExpenseTicketAnalyticsRow> tickets)
    {
        var total = tickets.Sum(t => t.Amount);
        var cashTickets = tickets.Where(t => t.PaymentMethod == PaymentMethod.Cash).ToList();
        var transferTickets = tickets.Where(t => t.PaymentMethod == PaymentMethod.Transfer).ToList();

        var cashTotal = cashTickets.Sum(t => t.Amount);
        var transferTotal = transferTickets.Sum(t => t.Amount);

        return new List<ExpenseClassificationSliceDto>
        {
            new()
            {
                Id = "efectivo",
                Label = "Efectivo",
                Description = "Pagos directos realizados desde caja",
                TotalAmount = cashTotal,
                Count = cashTickets.Count,
                AverageAmount = cashTickets.Count > 0 ? RoundCurrency(cashTotal / cashTickets.Count) : 0m,
                Percentage = CalculatePercentage(cashTotal, total)
            },
            new()
            {
                Id = "transferencia",
                Label = "Transferencia bancaria",
                Description = "Pagos vía SPEI o transferencia electrónica",
                TotalAmount = transferTotal,
                Count = transferTickets.Count,
                AverageAmount = transferTickets.Count > 0 ? RoundCurrency(transferTotal / transferTickets.Count) : 0m,
                Percentage = CalculatePercentage(transferTotal, total)
            }
        }
        .OrderByDescending(s => s.TotalAmount)
        .ToList();
    }

    private static List<ExpenseClassificationSliceDto> BuildPaymentStatusDistribution(List<ExpenseTicketAnalyticsRow> tickets)
    {
        var total = tickets.Sum(t => t.Amount);
        var paidTickets = tickets.Where(t => t.PaymentStatus == PaymentStatus.Paid).ToList();
        var pendingTickets = tickets.Where(t => t.PaymentStatus == PaymentStatus.Pending).ToList();

        var paidTotal = paidTickets.Sum(t => t.Amount);
        var pendingTotal = pendingTickets.Sum(t => t.Amount);

        return new List<ExpenseClassificationSliceDto>
        {
            new()
            {
                Id = "pagado",
                Label = "Liquidados (Pagados)",
                Description = "Gastos ya cubiertos en efectivo o SPEI",
                TotalAmount = paidTotal,
                Count = paidTickets.Count,
                AverageAmount = paidTickets.Count > 0 ? RoundCurrency(paidTotal / paidTickets.Count) : 0m,
                Percentage = CalculatePercentage(paidTotal, total)
            },
            new()
            {
                Id = "pendiente",
                Label = "Pendientes de pago",
                Description = "Tickets registrados en espera de liquidación",
                TotalAmount = pendingTotal,
                Count = pendingTickets.Count,
                AverageAmount = pendingTickets.Count > 0 ? RoundCurrency(pendingTotal / pendingTickets.Count) : 0m,
                Percentage = CalculatePercentage(pendingTotal, total)
            }
        }
        .OrderByDescending(s => s.TotalAmount)
        .ToList();
    }

    private static List<OperationalSupplierExpenseDto> BuildSupplierRanking(List<ExpenseTicketAnalyticsRow> tickets)
    {
        if (tickets.Count == 0)
        {
            return new List<OperationalSupplierExpenseDto>();
        }

        var totalAmount = tickets.Sum(t => t.Amount);

        var ranked = tickets
            .GroupBy(t => t.SupplierId)
            .Select(g =>
            {
                var sum = g.Sum(t => t.Amount);
                var paid = g.Where(t => t.PaymentStatus == PaymentStatus.Paid).Sum(t => t.Amount);
                var pending = g.Where(t => t.PaymentStatus == PaymentStatus.Pending).Sum(t => t.Amount);
                var count = g.Count();
                var name = g.Select(t => t.SupplierName).FirstOrDefault(n => !string.IsNullOrWhiteSpace(n)) ?? "Proveedor";

                return new OperationalSupplierExpenseDto
                {
                    SupplierId = g.Key,
                    SupplierName = name,
                    TotalAmount = sum,
                    PaidAmount = paid,
                    PendingAmount = pending,
                    Count = count,
                    AverageAmount = count > 0 ? RoundCurrency(sum / count) : 0m,
                    Percentage = CalculatePercentage(sum, totalAmount),
                    ProportionOfLeader = 0m
                };
            })
            .OrderByDescending(s => s.TotalAmount)
            .ThenBy(s => s.SupplierName, StringComparer.OrdinalIgnoreCase)
            .ToList();

        var leaderTotal = ranked[0].TotalAmount;
        foreach (var item in ranked)
        {
            item.ProportionOfLeader = leaderTotal > 0m
                ? CalculatePercentage(item.TotalAmount, leaderTotal)
                : 0m;
        }

        return ranked;
    }

    private async Task<ExpensePeriodComparisonDto> BuildAutomaticComparisonAsync(
        ExpenseAnalysisQueryRequest query,
        ExpenseTicketAnalyticsFilter baseFilter,
        List<ExpenseTicketAnalyticsRow> mainFilteredTickets,
        List<AvailableExpenseMonthDto> availableMonths)
    {
        if (availableMonths.Count == 0)
        {
            return InsufficientComparison(
                "No existen gastos registrados con los filtros actuales para realizar comparaciones entre periodos.");
        }

        WindowDefinition currentDef;
        WindowDefinition referenceDef;

        if (query.StartDate.HasValue && query.EndDate.HasValue)
        {
            var start = query.StartDate.Value;
            var end = query.EndDate.Value;

            if (query.Preset == "mes_anterior")
            {
                var (refStart, refEnd) = GetPreviousCalendarMonth(start.Year, start.Month);
                currentDef = new WindowDefinition(FormatMonthKeyLabel(start.Year, start.Month), start, end);
                referenceDef = new WindowDefinition(FormatMonthKeyLabel(refStart.Year, refStart.Month), refStart, refEnd);
            }
            else if (query.Preset == "este_mes")
            {
                var (prevMonthStart, prevMonthEnd) = GetPreviousCalendarMonth(end.Year, end.Month);
                var equivalentDay = Math.Min(end.Day, prevMonthEnd.Day);
                var refEnd = new DateOnly(prevMonthStart.Year, prevMonthStart.Month, equivalentDay);

                currentDef = new WindowDefinition(
                    $"Mes actual ({FormatDateRangeText(start, end)})",
                    start,
                    end);
                referenceDef = new WindowDefinition(
                    $"Mismo tramo mes previo ({FormatDateRangeText(prevMonthStart, refEnd)})",
                    prevMonthStart,
                    refEnd);
            }
            else
            {
                var days = InclusiveDaysBetween(start, end);
                var plural = days == 1 ? "" : "s";
                var refEnd = start.AddDays(-1);
                var refStart = start.AddDays(-days);

                currentDef = new WindowDefinition($"Periodo seleccionado ({days} día{plural})", start, end);
                referenceDef = new WindowDefinition($"Periodo anterior equivalente ({days} día{plural})", refStart, refEnd);
            }
        }
        else
        {
            if (availableMonths.Count < 2)
            {
                var reason = availableMonths.Count == 1
                    ? $"Solo existen gastos registrados en {availableMonths[0].Label}. Se requieren registros en al menos dos periodos para comparar variaciones."
                    : "No hay suficientes periodos con gastos registrados para realizar una comparación.";
                return InsufficientComparison(reason);
            }

            var latest = availableMonths[0];
            var previous = availableMonths[1];
            var (curStart, curEnd) = ParseMonthKeyRange(latest.Key);
            var (refStart, refEnd) = ParseMonthKeyRange(previous.Key);

            currentDef = new WindowDefinition(latest.Label, curStart, curEnd);
            referenceDef = new WindowDefinition(previous.Label, refStart, refEnd);
        }

        return await EvaluateComparisonWindowsAsync(
            baseFilter,
            query.StartDate,
            query.EndDate,
            mainFilteredTickets,
            currentDef,
            referenceDef);
    }

    private async Task<ExpensePeriodComparisonDto> BuildMonthComparisonAsync(
        ExpenseTicketAnalyticsFilter baseFilter,
        DateOnly? mainStart,
        DateOnly? mainEnd,
        List<ExpenseTicketAnalyticsRow> mainFilteredTickets,
        string? currentMonthKey,
        string? referenceMonthKey)
    {
        if (string.IsNullOrWhiteSpace(currentMonthKey) || string.IsNullOrWhiteSpace(referenceMonthKey))
        {
            return InsufficientComparison("Selecciona dos meses con registros para consultar su comparación.");
        }

        if (string.Equals(currentMonthKey, referenceMonthKey, StringComparison.OrdinalIgnoreCase))
        {
            return InsufficientComparison(
                "Selecciona dos meses distintos (periodo analizado y periodo de referencia) para calcular variaciones.");
        }

        var (curStart, curEnd) = ParseMonthKeyRange(currentMonthKey);
        var (refStart, refEnd) = ParseMonthKeyRange(referenceMonthKey);

        var currentDef = new WindowDefinition(FormatMonthKeyLabel(curStart.Year, curStart.Month), curStart, curEnd);
        var referenceDef = new WindowDefinition(FormatMonthKeyLabel(refStart.Year, refStart.Month), refStart, refEnd);

        return await EvaluateComparisonWindowsAsync(
            baseFilter,
            mainStart,
            mainEnd,
            mainFilteredTickets,
            currentDef,
            referenceDef);
    }

    private async Task<ExpensePeriodComparisonDto> EvaluateComparisonWindowsAsync(
        ExpenseTicketAnalyticsFilter baseFilter,
        DateOnly? mainStart,
        DateOnly? mainEnd,
        List<ExpenseTicketAnalyticsRow> mainFilteredTickets,
        WindowDefinition currentDef,
        WindowDefinition referenceDef)
    {
        List<ExpenseTicketAnalyticsRow> currentTickets;
        if (mainStart == currentDef.Start && mainEnd == currentDef.End)
        {
            currentTickets = mainFilteredTickets;
        }
        else
        {
            currentTickets = await _analyticsRepository.GetFilteredTicketsAsync(new ExpenseTicketAnalyticsFilter
            {
                StartDate = currentDef.Start,
                EndDate = currentDef.End,
                SupplierId = baseFilter.SupplierId,
                PaymentMethod = baseFilter.PaymentMethod,
                PaymentStatus = baseFilter.PaymentStatus
            });
        }

        var referenceTickets = await _analyticsRepository.GetFilteredTicketsAsync(new ExpenseTicketAnalyticsFilter
        {
            StartDate = referenceDef.Start,
            EndDate = referenceDef.End,
            SupplierId = baseFilter.SupplierId,
            PaymentMethod = baseFilter.PaymentMethod,
            PaymentStatus = baseFilter.PaymentStatus
        });

        var currentWindow = SummarizeWindow(currentDef, currentTickets);
        var referenceWindow = SummarizeWindow(referenceDef, referenceTickets);

        if (currentWindow.Count == 0 || referenceWindow.Count == 0)
        {
            var reason = currentWindow.Count == 0 && referenceWindow.Count == 0
                ? $"Ni el periodo analizado ({currentWindow.RangeText}) ni el periodo de referencia ({referenceWindow.RangeText}) tienen gastos registrados."
                : currentWindow.Count == 0
                    ? $"El periodo analizado ({currentWindow.RangeText}) no tiene gastos registrados para comparar contra {referenceWindow.Label}."
                    : $"El periodo de referencia ({referenceWindow.RangeText}) no cuenta con gastos registrados, por lo que no hay base histórica suficiente para calcular variaciones.";

            return new ExpensePeriodComparisonDto
            {
                HasSufficientData = false,
                InsufficientDataReason = reason,
                CurrentWindow = currentWindow,
                ReferenceWindow = referenceWindow
            };
        }

        var byPaymentMethod = BuildClassificationVariations(
            BuildPaymentMethodDistribution(currentTickets),
            BuildPaymentMethodDistribution(referenceTickets),
            new[] { "efectivo", "transferencia" });

        var byPaymentStatus = BuildClassificationVariations(
            BuildPaymentStatusDistribution(currentTickets),
            BuildPaymentStatusDistribution(referenceTickets),
            new[] { "pagado", "pendiente" });

        var curSuppliers = BuildSupplierRanking(currentTickets).ToDictionary(s => s.SupplierId);
        var refSuppliers = BuildSupplierRanking(referenceTickets).ToDictionary(s => s.SupplierId);
        var allSupplierIds = curSuppliers.Keys.Union(refSuppliers.Keys);

        var bySupplier = allSupplierIds
            .Select(id =>
            {
                curSuppliers.TryGetValue(id, out var cur);
                refSuppliers.TryGetValue(id, out var reference);
                var name = cur?.SupplierName ?? reference?.SupplierName ?? "Proveedor";

                return BuildVariationItem(
                    id.ToString(),
                    name,
                    cur?.TotalAmount ?? 0m,
                    cur?.Count ?? 0,
                    reference?.TotalAmount ?? 0m,
                    reference?.Count ?? 0);
            })
            .OrderByDescending(v => Math.Max(v.CurrentAmount, v.ReferenceAmount))
            .ThenByDescending(v => Math.Abs(v.AmountDifference))
            .ToList();

        var totalDiff = currentWindow.TotalAmount - referenceWindow.TotalAmount;
        var countDiff = currentWindow.Count - referenceWindow.Count;
        var avgDiff = currentWindow.AverageAmount - referenceWindow.AverageAmount;

        return new ExpensePeriodComparisonDto
        {
            HasSufficientData = true,
            InsufficientDataReason = null,
            CurrentWindow = currentWindow,
            ReferenceWindow = referenceWindow,
            TotalDifference = totalDiff,
            TotalVariationPct = referenceWindow.TotalAmount > 0m
                ? RoundPercentage((totalDiff / referenceWindow.TotalAmount) * 100m)
                : null,
            CountDifference = countDiff,
            CountVariationPct = referenceWindow.Count > 0
                ? RoundPercentage(((decimal)countDiff / referenceWindow.Count) * 100m)
                : null,
            AverageDifference = avgDiff,
            AverageVariationPct = referenceWindow.AverageAmount > 0m
                ? RoundPercentage((avgDiff / referenceWindow.AverageAmount) * 100m)
                : null,
            ByPaymentMethod = byPaymentMethod,
            ByPaymentStatus = byPaymentStatus,
            BySupplier = bySupplier
        };
    }

    private static List<ExpenseVariationItemDto> BuildClassificationVariations(
        List<ExpenseClassificationSliceDto> currentSlices,
        List<ExpenseClassificationSliceDto> referenceSlices,
        string[] orderedIds)
    {
        var curMap = currentSlices.ToDictionary(s => s.Id);
        var refMap = referenceSlices.ToDictionary(s => s.Id);

        return orderedIds
            .Select(id =>
            {
                curMap.TryGetValue(id, out var cur);
                refMap.TryGetValue(id, out var reference);
                var label = cur?.Label ?? reference?.Label ?? id;

                return BuildVariationItem(
                    id,
                    label,
                    cur?.TotalAmount ?? 0m,
                    cur?.Count ?? 0,
                    reference?.TotalAmount ?? 0m,
                    reference?.Count ?? 0);
            })
            .Where(item => item.CurrentAmount > 0m || item.ReferenceAmount > 0m)
            .ToList();
    }

    private static ExpenseVariationItemDto BuildVariationItem(
        string id,
        string name,
        decimal currentAmount,
        int currentCount,
        decimal referenceAmount,
        int referenceCount)
    {
        var difference = currentAmount - referenceAmount;
        decimal? variationPct = null;
        var status = "sin_cambio";

        if (referenceAmount == 0m && currentAmount > 0m)
        {
            status = "nuevo";
        }
        else if (referenceAmount > 0m && currentAmount == 0m)
        {
            variationPct = -100m;
            status = "sin_gasto_actual";
        }
        else if (referenceAmount > 0m)
        {
            variationPct = RoundPercentage((difference / referenceAmount) * 100m);
            if (difference > 0.005m) status = "aumento";
            else if (difference < -0.005m) status = "disminucion";
        }

        return new ExpenseVariationItemDto
        {
            Id = id,
            Name = name,
            CurrentAmount = currentAmount,
            CurrentCount = currentCount,
            ReferenceAmount = referenceAmount,
            ReferenceCount = referenceCount,
            AmountDifference = difference,
            VariationPct = variationPct,
            VariationStatus = status
        };
    }

    private static ComparisonWindowSummaryDto SummarizeWindow(WindowDefinition def, List<ExpenseTicketAnalyticsRow> tickets)
    {
        var total = tickets.Sum(t => t.Amount);
        var count = tickets.Count;

        return new ComparisonWindowSummaryDto
        {
            Label = def.Label,
            RangeText = FormatDateRangeText(def.Start, def.End),
            StartDate = def.Start,
            EndDate = def.End,
            TotalAmount = total,
            Count = count,
            AverageAmount = count > 0 ? RoundCurrency(total / count) : 0m
        };
    }

    private static ExpensePeriodComparisonDto InsufficientComparison(string reason)
    {
        return new ExpensePeriodComparisonDto
        {
            HasSufficientData = false,
            InsufficientDataReason = reason
        };
    }

    private static PeriodBucketMeta CreatePeriodBucketMeta(DateOnly date, ExpensePeriodGrouping groupBy)
    {
        switch (groupBy)
        {
            case ExpensePeriodGrouping.Day:
            {
                var shortMonth = ShortMonthNames[date.Month - 1];
                return new PeriodBucketMeta(
                    date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                    $"{date.Day:D2} {shortMonth} {date.Year}",
                    $"{date.Day:D2} {shortMonth}",
                    date,
                    date);
            }

            case ExpensePeriodGrouping.Week:
            {
                var dateTime = date.ToDateTime(TimeOnly.MinValue);
                var isoYear = ISOWeek.GetYear(dateTime);
                var isoWeek = ISOWeek.GetWeekOfYear(dateTime);
                var weekStart = DateOnly.FromDateTime(ISOWeek.ToDateTime(isoYear, isoWeek, DayOfWeek.Monday));
                var weekEnd = weekStart.AddDays(6);
                var startMonth = ShortMonthNames[weekStart.Month - 1];
                var endMonth = ShortMonthNames[weekEnd.Month - 1];

                return new PeriodBucketMeta(
                    $"{isoYear:D4}-W{isoWeek:D2}",
                    $"Semana {isoWeek:D2} ({weekStart.Day:D2} {startMonth} – {weekEnd.Day:D2} {endMonth} {weekEnd.Year})",
                    $"{weekStart.Day:D2} {startMonth}",
                    weekStart,
                    weekEnd);
            }

            case ExpensePeriodGrouping.Year:
                return new PeriodBucketMeta(
                    $"{date.Year:D4}",
                    $"Año {date.Year:D4}",
                    $"{date.Year:D4}",
                    new DateOnly(date.Year, 1, 1),
                    new DateOnly(date.Year, 12, 31));

            case ExpensePeriodGrouping.Month:
            default:
            {
                var monthStart = new DateOnly(date.Year, date.Month, 1);
                var monthEnd = monthStart.AddMonths(1).AddDays(-1);
                var shortMonth = ShortMonthNames[date.Month - 1];
                var capitalizedShort = char.ToUpperInvariant(shortMonth[0]) + shortMonth[1..];
                var yearSuffix = (date.Year % 100).ToString("D2", CultureInfo.InvariantCulture);

                return new PeriodBucketMeta(
                    $"{date.Year:D4}-{date.Month:D2}",
                    $"{MonthNames[date.Month - 1]} {date.Year}",
                    $"{capitalizedShort} {yearSuffix}",
                    monthStart,
                    monthEnd);
            }
        }
    }

    private static DateOnly GetTicketDate(ExpenseTicketAnalyticsRow ticket)
    {
        var dt = ticket.ExpenseDate.Kind == DateTimeKind.Local
            ? ticket.ExpenseDate.ToUniversalTime()
            : ticket.ExpenseDate;
        return DateOnly.FromDateTime(dt);
    }

    private static int InclusiveDaysBetween(DateOnly start, DateOnly end)
    {
        return Math.Max(1, end.DayNumber - start.DayNumber + 1);
    }

    private static (DateOnly Start, DateOnly End) ParseMonthKeyRange(string monthKey)
    {
        var parts = monthKey.Split('-');
        var year = int.Parse(parts[0], CultureInfo.InvariantCulture);
        var month = int.Parse(parts[1], CultureInfo.InvariantCulture);
        var start = new DateOnly(year, month, 1);
        var end = start.AddMonths(1).AddDays(-1);
        return (start, end);
    }

    private static string FormatMonthKeyLabel(int year, int month)
    {
        return $"{MonthNames[month - 1]} {year:D4}";
    }

    private static string FormatShortDate(DateOnly date)
    {
        return $"{date.Day:D2} {ShortMonthNames[date.Month - 1]} {date.Year:D4}";
    }

    private static string FormatDateRangeText(DateOnly start, DateOnly end)
    {
        return start == end
            ? FormatShortDate(start)
            : $"{FormatShortDate(start)} – {FormatShortDate(end)}";
    }

    private static decimal CalculatePercentage(decimal part, decimal total)
    {
        if (total <= 0m) return 0m;
        return RoundPercentage((part / total) * 100m);
    }

    private static decimal RoundCurrency(decimal value)
    {
        return Math.Round(value, 2, MidpointRounding.AwayFromZero);
    }

    private static decimal RoundPercentage(decimal value)
    {
        return Math.Round(value, 2, MidpointRounding.AwayFromZero);
    }

    private readonly record struct PeriodBucketMeta(
        string Key,
        string Label,
        string ShortLabel,
        DateOnly PeriodStart,
        DateOnly PeriodEnd);

    private readonly record struct WindowDefinition(
        string Label,
        DateOnly Start,
        DateOnly End);

    private sealed class PeriodAccumulator
    {
        public PeriodAccumulator(PeriodBucketMeta meta)
        {
            Meta = meta;
        }

        public PeriodBucketMeta Meta { get; }
        public decimal TotalAmount { get; set; }
        public decimal PaidAmount { get; set; }
        public decimal PendingAmount { get; set; }
        public int Count { get; set; }
    }
}
