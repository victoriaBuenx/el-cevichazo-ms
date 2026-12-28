using ElCevichazo.Application.ExpenseHistory.DTOs;
using ElCevichazo.Application.ExpenseHistory.Exceptions;
using ElCevichazo.Application.ExpenseHistory.Interfaces;
using ElCevichazo.Domain.Entities;
using ElCevichazo.Domain.Enums;

namespace ElCevichazo.Application.ExpenseHistory.UseCases;

public class GetExpenseHistoryUseCase
{
    private readonly IExpenseHistoryRepository _expenseHistoryRepository;

    public GetExpenseHistoryUseCase(IExpenseHistoryRepository expenseHistoryRepository)
    {
        _expenseHistoryRepository = expenseHistoryRepository;
    }

    public async Task<List<ExpenseHistoryItemResponse>> ExecuteAsync(ExpenseHistoryFilterRequest? request)
    {
        var filter = NormalizeAndValidate(request ?? new ExpenseHistoryFilterRequest());

        var items = new List<ExpenseHistoryItemResponse>();

        if (ShouldInclude(filter, ExpenseType.Ticket))
        {
            var tickets = await _expenseHistoryRepository.GetTicketsAsync(filter);
            items.AddRange(tickets.Select(MapTicket));
        }

        if (ShouldInclude(filter, ExpenseType.Service))
        {
            var services = await _expenseHistoryRepository.GetServicesAsync(filter);
            items.AddRange(services.Select(MapService));
        }

        if (ShouldInclude(filter, ExpenseType.Recurring))
        {
            var recurringExpenses = await _expenseHistoryRepository.GetRecurringExpensesAsync(filter);
            items.AddRange(recurringExpenses.Select(MapRecurringExpense));
        }

        return items
            .OrderByDescending(i => i.Date)
            .ThenByDescending(i => i.CreatedAt)
            .ToList();
    }

    private static ExpenseHistoryFilterRequest NormalizeAndValidate(ExpenseHistoryFilterRequest request)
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

        if (request.Type.HasValue && !Enum.IsDefined(request.Type.Value))
        {
            throw new ArgumentException("El tipo de gasto no es válido.");
        }

        var search = request.Search?.Trim();

        return new ExpenseHistoryFilterRequest
        {
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            SupplierId = request.SupplierId,
            WithoutSupplier = request.WithoutSupplier,
            Type = request.Type,
            Search = string.IsNullOrEmpty(search) ? null : search
        };
    }

    private static bool ShouldInclude(ExpenseHistoryFilterRequest filter, ExpenseType type)
    {
        return !filter.Type.HasValue || filter.Type.Value == type;
    }

    private static ExpenseHistoryItemResponse MapTicket(ExpenseTicket ticket)
    {
        return new ExpenseHistoryItemResponse
        {
            Id = $"ticket-{ticket.Id}",
            SourceId = ticket.Id,
            ExpenseType = ExpenseType.Ticket,
            Date = DateOnly.FromDateTime(ticket.ExpenseDate),
            DateLabel = "Fecha del gasto",
            SupplierId = ticket.SupplierId,
            SupplierName = ticket.Supplier?.Name,
            Concept = ticket.Description,
            SecondaryDetail = ticket.Notes,
            Amount = ticket.Amount,
            PaymentMethod = ticket.PaymentMethod,
            PaymentStatus = ticket.PaymentStatus,
            RegisteredBy = ticket.RegisteredByUser?.UserName,
            VoucherUrl = ticket.VoucherUrl,
            VoucherOriginalName = ticket.VoucherOriginalName,
            TransferVoucherUrl = ticket.TransferVoucherUrl,
            TransferVoucherOriginalName = ticket.TransferVoucherOriginalName,
            CreatedAt = ticket.CreatedAt
        };
    }

    private static ExpenseHistoryItemResponse MapService(Service service)
    {
        return new ExpenseHistoryItemResponse
        {
            Id = $"servicio-{service.Id}",
            SourceId = service.Id,
            ExpenseType = ExpenseType.Service,
            Date = service.NextDueDate ?? DateOnly.FromDateTime(service.CreatedAt),
            DateLabel = service.NextDueDate.HasValue ? "Próximo vencimiento" : "Fecha de registro",
            SupplierId = service.SupplierId,
            SupplierName = service.Supplier?.Name,
            Concept = service.Name,
            SecondaryDetail = service.Description,
            Amount = service.Amount,
            IsActive = service.IsActive,
            PaymentFrequency = service.PaymentFrequency,
            NextDueDate = service.NextDueDate,
            CreatedAt = service.CreatedAt
        };
    }

    private static ExpenseHistoryItemResponse MapRecurringExpense(RecurringExpense recurringExpense)
    {
        var serviceName = recurringExpense.Service?.Name;

        return new ExpenseHistoryItemResponse
        {
            Id = $"recurrente-{recurringExpense.Id}",
            SourceId = recurringExpense.Id,
            ExpenseType = ExpenseType.Recurring,
            Date = recurringExpense.StartDate,
            DateLabel = "Fecha de inicio",
            SupplierId = recurringExpense.SupplierId,
            SupplierName = recurringExpense.Supplier?.Name,
            Concept = recurringExpense.Name,
            SecondaryDetail = string.IsNullOrWhiteSpace(serviceName) ? null : $"Servicio: {serviceName}",
            AssociatedServiceName = serviceName,
            Amount = recurringExpense.EstimatedAmount,
            IsActive = recurringExpense.IsActive,
            PaymentFrequency = recurringExpense.PaymentFrequency,
            NextDueDate = recurringExpense.NextDueDate,
            CreatedAt = recurringExpense.CreatedAt
        };
    }
}
