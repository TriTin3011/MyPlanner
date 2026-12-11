using MyPlanner.BLL.Common;
using MyPlanner.BLL.Localization;
using MyPlanner.Core.Domain;
using MyPlanner.Core.Dtos;
using MyPlanner.Core.Entities;
using MyPlanner.DAL.Features.Tasks;

namespace MyPlanner.BLL.Features.Tasks;

public class RecurringService(IRecurringRepository rules, ITaskRepository tasks, TimeProvider clock) : IRecurringService
{
    public Task<List<RecurringTaskDto>> ListAsync(CancellationToken ct) => rules.ListAsync(ct);

    public async Task<RecurringTaskDto> CreateAsync(SaveRecurringRequest req, CancellationToken ct)
    {
        var rule = new RecurringTask
        {
            Id = Guid.NewGuid(),
            Order = await rules.NextOrderAsync(ct),
            CreatedAt = clock.GetUtcNow(),
        };
        Apply(rule, req);
        rules.Add(rule);
        await rules.SaveChangesAsync(ct);
        return (await rules.GetAsync(rule.Id, ct))!;
    }

    // Sửa rule (tạm dừng, đổi thứ, đặt ngày kết thúc…): việc tương lai chưa xong mà lịch mới không còn
    // "muốn" thì xoá; việc vẫn khớp thì giữ (giữ cả chỉnh sửa riêng của người dùng trên việc đó).
    // Ngày mới khớp lịch sẽ do materialize sinh thêm (client gọi ngay sau khi sửa).
    public async Task<RecurringTaskDto> UpdateAsync(Guid id, SaveRecurringRequest req, DateOnly? today, CancellationToken ct)
    {
        var rule = await rules.FindAsync(id, ct) ?? throw AppException.NotFound(Messages.RecurringTask);
        Apply(rule, req);
        if (today is { } day)
        {
            foreach (var task in await tasks.FindUpcomingOfRuleAsync(id, day, ct))
                if (!Recurrence.Covers(rule, task.Date)) tasks.Remove(task);
        }
        // Rule và Task dùng chung một AppDbContext (scoped), nên một lần SaveChanges ghi cả hai trong một transaction.
        await rules.SaveChangesAsync(ct);
        return (await rules.GetAsync(id, ct))!;
    }

    // Chép request vào entity. Trường không thuộc kiểu lặp đang chọn được xoá về null để DB không giữ
    // giá trị "mồ côi" (VD đổi từ "ngày 29 mỗi tháng" sang "hằng tuần" thì MonthDay về null).
    private static void Apply(RecurringTask rule, SaveRecurringRequest req)
    {
        rule.Title = req.Title.Trim();
        rule.Kind = req.Kind;
        rule.Weekdays = req.Kind == RecurrenceKind.MonthDay ? [] : req.Weekdays.Distinct().Order().ToList();
        rule.MonthDay = req.Kind == RecurrenceKind.MonthDay ? req.MonthDay : null;
        rule.MonthWeek = req.Kind == RecurrenceKind.MonthWeekday ? req.MonthWeek : null;
        rule.Tags = req.Tags?.Distinct().ToList() ?? [];
        rule.Active = req.Active;
        rule.StartDate = req.StartDate;
        rule.EndDate = req.EndDate;
    }

    // Kéo thả trong modal: gán Order theo đúng thứ tự id gửi lên.
    public async Task ReorderAsync(IReadOnlyList<Guid> ids, CancellationToken ct)
    {
        var all = (await rules.FindAllAsync(ct)).ToDictionary(r => r.Id);
        if (ids.Any(id => !all.ContainsKey(id))) throw AppException.NotFound(Messages.RecurringTask);
        for (var i = 0; i < ids.Count; i++) all[ids[i]].Order = i;
        await rules.SaveChangesAsync(ct);
    }

    // Xoá khuôn: việc của các ngày đã qua và việc đã xong giữ làm lịch sử (thống kê không đổi);
    // việc từ hôm nay trở đi chưa xong là việc "sinh trước", chưa xảy ra, nên xoá theo.
    public async Task DeleteAsync(Guid id, DateOnly? today, CancellationToken ct)
    {
        var rule = await rules.FindAsync(id, ct) ?? throw AppException.NotFound(Messages.RecurringTask);
        if (today is { } day)
        {
            foreach (var task in await tasks.FindUpcomingOfRuleAsync(id, day, ct)) tasks.Remove(task);
        }
        rules.Remove(rule);
        await rules.SaveChangesAsync(ct);
    }

    // Sinh Task cho các ngày trong [from, to] (không quá today + 7). Gọi qua POST, không gắn vào GET (SPEC §14.2).
    // Idempotent: gọi nhiều lần không sinh trùng vì bỏ qua (recurringId, date) đã có.
    public async Task<int> MaterializeAsync(DateOnly from, DateOnly to, DateOnly today, CancellationToken ct)
    {
        var active = await rules.ListActiveEntitiesAsync(ct);
        if (active.Count == 0) return 0;

        var existing = await tasks.RecurringDatesAsync(from, to, ct);
        var now = clock.GetUtcNow();
        var created = 0;
        var nextOrder = new Dictionary<DateOnly, int>();

        foreach (var rule in active)
        {
            var have = existing.Where(e => e.RecurringId == rule.Id).Select(e => e.Date).ToHashSet();
            foreach (var date in Recurrence.DatesToCreate(rule, from, to, today, have))
            {
                if (!nextOrder.TryGetValue(date, out var order)) order = await tasks.NextOrderAsync(date, ct);
                nextOrder[date] = order + 1;
                tasks.Add(new TaskItem
                {
                    Id = Guid.NewGuid(), Title = rule.Title, Date = date, Tags = [.. rule.Tags],
                    RecurringId = rule.Id, Order = order, CreatedAt = now, UpdatedAt = now,
                });
                created++;
            }
        }

        if (created > 0) await tasks.SaveChangesAsync(ct);
        return created;
    }
}
