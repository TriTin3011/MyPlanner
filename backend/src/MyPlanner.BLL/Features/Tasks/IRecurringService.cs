using MyPlanner.BLL.Common;
using MyPlanner.Core.Domain;
using MyPlanner.Core.Dtos;
using MyPlanner.Core.Entities;
using MyPlanner.DAL.Features.Tasks;

namespace MyPlanner.BLL.Features.Tasks;

public interface IRecurringService
{
    Task<List<RecurringTaskDto>> ListAsync(CancellationToken ct);
    Task<RecurringTaskDto> CreateAsync(SaveRecurringRequest req, CancellationToken ct);
    Task<RecurringTaskDto> UpdateAsync(Guid id, SaveRecurringRequest req, CancellationToken ct);
    Task DeleteAsync(Guid id, CancellationToken ct);
    Task ReorderAsync(IReadOnlyList<Guid> ids, CancellationToken ct);
    Task<int> MaterializeAsync(DateOnly from, DateOnly to, DateOnly today, CancellationToken ct);
}
