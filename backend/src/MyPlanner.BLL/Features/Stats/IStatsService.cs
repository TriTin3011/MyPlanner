using MyPlanner.Core.Dtos;

namespace MyPlanner.BLL.Features.Stats;

public interface IStatsService
{
    Task<StatsDto> GetAsync(string range, DateOnly today, CancellationToken ct);
}
