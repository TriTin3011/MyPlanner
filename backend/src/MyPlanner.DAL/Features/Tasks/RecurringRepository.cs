using Microsoft.EntityFrameworkCore;
using MyPlanner.Core.Dtos;
using MyPlanner.Core.Entities;

namespace MyPlanner.DAL.Features.Tasks;

public class RecurringRepository(AppDbContext db) : IRecurringRepository
{
    public Task<List<RecurringTaskDto>> ListAsync(CancellationToken ct) =>
        db.RecurringTasks.AsNoTracking().OrderBy(r => r.Order).ThenBy(r => r.CreatedAt)
            .Select(Projections.Recurring).ToListAsync(ct);

    public Task<RecurringTaskDto?> GetAsync(Guid id, CancellationToken ct) =>
        db.RecurringTasks.AsNoTracking().Where(r => r.Id == id).Select(Projections.Recurring).FirstOrDefaultAsync(ct);

    // Hàm Recurrence.DatesToCreate (Core) cần entity nên ở đây đọc entity, AsNoTracking vì chỉ đọc.
    public Task<List<RecurringTask>> ListActiveEntitiesAsync(CancellationToken ct) =>
        db.RecurringTasks.AsNoTracking().Where(r => r.Active).ToListAsync(ct);

    public Task<RecurringTask?> FindAsync(Guid id, CancellationToken ct) =>
        db.RecurringTasks.FirstOrDefaultAsync(r => r.Id == id, ct);

    public Task<List<RecurringTask>> FindAllAsync(CancellationToken ct) => db.RecurringTasks.ToListAsync(ct);

    // MaxAsync trên tập rỗng ném lỗi, nên ép sang int? rồi ?? -1.
    public async Task<int> NextOrderAsync(CancellationToken ct) =>
        (await db.RecurringTasks.MaxAsync(r => (int?)r.Order, ct) ?? -1) + 1;

    public void Add(RecurringTask rule) => db.RecurringTasks.Add(rule);
    public void Remove(RecurringTask rule) => db.RecurringTasks.Remove(rule);
    public Task SaveChangesAsync(CancellationToken ct) => db.SaveChangesAsync(ct);
}
