using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MyPlanner.DAL.Features.Auth;
using MyPlanner.DAL.Features.Data;
using MyPlanner.DAL.Features.Goals;
using MyPlanner.DAL.Features.Habits;
using MyPlanner.DAL.Features.Health;
using MyPlanner.DAL.Features.Notes;
using MyPlanner.DAL.Features.Stats;
using MyPlanner.DAL.Features.Tasks;

namespace MyPlanner.DAL;

// Điểm đăng ký DI của tầng DAL. BLL gọi hàm này; Api không biết DAL có gì bên trong.
public static class DependencyInjection
{
    public static IServiceCollection AddDataAccess(this IServiceCollection services, string connectionString)
    {
        // AppDbContext scoped: mỗi HTTP request một instance.
        services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));

        // Repository scoped, cùng vòng đời với AppDbContext mà nó dùng.
        services.AddScoped<IHealthRepository, HealthRepository>();
        services.AddScoped<ITaskRepository, TaskRepository>();
        services.AddScoped<IRecurringRepository, RecurringRepository>();
        services.AddScoped<IHabitRepository, HabitRepository>();
        services.AddScoped<IGoalRepository, GoalRepository>();
        services.AddScoped<IGoalAreaRepository, GoalAreaRepository>();
        services.AddScoped<INoteRepository, NoteRepository>();
        services.AddScoped<IYearRepository, YearRepository>();
        services.AddScoped<IDataRepository, DataRepository>();
        services.AddScoped<IStatsRepository, StatsRepository>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
        services.AddScoped<Features.Focus.IFocusRepository, Features.Focus.FocusRepository>();
        services.AddSingleton<MyPlanner.Core.Storage.IFileStorage, Storage.S3FileStorage>();

        return services;
    }
}
