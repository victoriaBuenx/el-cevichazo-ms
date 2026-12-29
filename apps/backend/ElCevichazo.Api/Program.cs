using ElCevichazo.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;
using ElCevichazo.Application.Auth.Interfaces;
using ElCevichazo.Infrastructure.Repositories;
using ElCevichazo.Infrastructure.Services;
using ElCevichazo.Application.Interfaces;
using ElCevichazo.Application.Auth.UseCases;
using ElCevichazo.Application.Users.UseCases;
using ElCevichazo.Application.Users.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using ElCevichazo.Application.Suppliers.Interfaces;
using ElCevichazo.Application.Suppliers.UseCases;
using ElCevichazo.Application.ExpenseTickets.Interfaces;
using ElCevichazo.Application.ExpenseTickets.UseCases;
using ElCevichazo.Application.Services.Interfaces;
using ElCevichazo.Application.Services.UseCases;
using ElCevichazo.Application.RecurringExpenses.Interfaces;
using ElCevichazo.Application.RecurringExpenses.UseCases;
using ElCevichazo.Application.ExpenseHistory.Interfaces;
using ElCevichazo.Application.ExpenseHistory.UseCases;
using ElCevichazo.Application.ExpenseAnalytics.Interfaces;
using ElCevichazo.Application.ExpenseAnalytics.UseCases;
using ElCevichazo.Application.Dashboard.Interfaces;
using ElCevichazo.Application.Dashboard.UseCases;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(
    builder.Configuration.GetConnectionString("DefaultConnection")
));

var jwtSecret = builder.Configuration["Jwt:Secret"]
    ?? throw new InvalidOperationException("JWT secret is not configured.");

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException("JWT issuer is not configured.");

var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException("JWT audience is not configured.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSecret)),

            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,

            ValidateAudience = true,
            ValidAudience = jwtAudience,

            ValidateLifetime = true,

            ClockSkew = TimeSpan.Zero
        };
    });
    
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy =>
    {
        policy.RequireRole("Admin");
    });

    options.AddPolicy("UserOnly", policy =>
    {
        policy.RequireRole("User");
    });

});

builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
builder.Services.AddScoped<IJwtService, JwtService>();
builder.Services.AddScoped<IPasswordHasher, PasswordHasher>();
builder.Services.AddScoped<ISuppliersRepository, SupplierRepository>();
builder.Services.AddScoped<IExpenseTicketRepository, ExpenseTicketRepository>();
builder.Services.AddScoped<IServicesRepository, ServicesRepository>();
builder.Services.AddScoped<IRecurringExpensesRepository, RecurringExpensesRepository>();
builder.Services.AddScoped<IExpenseHistoryRepository, ExpenseHistoryRepository>();
builder.Services.AddScoped<IExpenseAnalyticsRepository, ExpenseAnalyticsRepository>();
builder.Services.AddScoped<IDashboardRepository, DashboardRepository>();

builder.Services.AddScoped<LoginUseCase>();
builder.Services.AddScoped<LogoutUseCase>();
builder.Services.AddScoped<RegisterUseCase>();
builder.Services.AddScoped<GetUsersUseCase>();
builder.Services.AddScoped<UpdateUserUseCase>();
builder.Services.AddScoped<UpdateUserStatusUseCase>();
builder.Services.AddScoped<GetSuppliersUseCase>();
builder.Services.AddScoped<RegisterSuppliersUseCase>();
builder.Services.AddScoped<UpdateSupplierUseCase>();
builder.Services.AddScoped<UpdateSupplierStatusUseCase>();
builder.Services.AddScoped<GetExpenseTicketsUseCase>();
builder.Services.AddScoped<RegisterExpenseTicketUseCase>();
builder.Services.AddScoped<UpdateExpenseTicketUseCase>();
builder.Services.AddScoped<DeleteExpenseTicketUseCase>();
builder.Services.AddScoped<GetServicesUseCase>();
builder.Services.AddScoped<RegisterServicesUseCase>();
builder.Services.AddScoped<UpdateServiceUseCase>();
builder.Services.AddScoped<UpdateServiceStatusUseCase>();
builder.Services.AddScoped<GetRecurringExpensesUseCase>();
builder.Services.AddScoped<RegisterRecurringExpenseUseCase>();
builder.Services.AddScoped<UpdateRecurringExpenseUseCase>();
builder.Services.AddScoped<UpdateRecurringExpenseStatusUseCase>();
builder.Services.AddScoped<GetExpenseHistoryUseCase>();
builder.Services.AddScoped<GetExpenseSummaryUseCase>();
builder.Services.AddScoped<GetOperationalExpenseAnalysisUseCase>();
builder.Services.AddScoped<GetDashboardSummaryUseCase>();



builder.Services.AddControllers();
builder.Services.AddCors(options =>
{
    options.AddPolicy ("Frontend", policy =>
    {
        policy
            .WithOrigins("http://localhost:3000")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});


var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
