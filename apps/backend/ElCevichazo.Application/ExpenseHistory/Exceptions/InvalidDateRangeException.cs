namespace ElCevichazo.Application.ExpenseHistory.Exceptions;

public class InvalidDateRangeException : Exception
{
    public InvalidDateRangeException(string message = "La fecha inicial no puede ser posterior a la fecha final.")
        : base(message)
    {
    }
}
