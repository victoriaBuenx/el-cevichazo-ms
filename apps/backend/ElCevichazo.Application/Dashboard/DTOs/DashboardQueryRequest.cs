namespace ElCevichazo.Application.Dashboard.DTOs;

public class DashboardQueryRequest
{
    public int TrendMonths { get; set; } = 6;
    public int UpcomingDays { get; set; } = 7;
}
