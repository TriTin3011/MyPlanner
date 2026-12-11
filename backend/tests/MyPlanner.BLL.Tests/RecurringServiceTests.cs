using MyPlanner.BLL.Features.Tasks;
using MyPlanner.Core.Dtos;
using MyPlanner.Core.Entities;
using MyPlanner.DAL.Features.Tasks;

namespace MyPlanner.BLL.Tests;

// Xoá/sửa quy tắc lặp phải dọn việc "sinh trước" ở tương lai nhưng giữ lịch sử (SPEC §12.2).
public class RecurringServiceTests
{
    private static readonly DateOnly Today = new(2026, 12, 11); // Thứ 6

    private readonly RecurringTask _rule = new()
    {
        Id = Guid.NewGuid(), Title = "Đọc sách", Weekdays = [1, 2, 3, 4, 5, 6, 7], StartDate = new(2026, 12, 1),
    };

    private readonly FakeRules _rules;
    private readonly FakeTasks _tasks;
    private readonly RecurringService _service;

    public RecurringServiceTests()
    {
        _rules = new FakeRules(_rule);
        _tasks = new FakeTasks();
        _service = new RecurringService(_rules, _tasks, TimeProvider.System);
    }

    private TaskItem AddTask(DateOnly date, bool done = false, DateOnly? originalDate = null, Guid? recurringId = null)
    {
        var task = new TaskItem
        {
            Id = Guid.NewGuid(), Title = _rule.Title, Date = date, Done = done,
            OriginalDate = originalDate, RecurringId = recurringId ?? _rule.Id,
        };
        _tasks.All.Add(task);
        return task;
    }

    [Fact]
    public async Task Delete_with_today_removes_upcoming_undone_tasks_and_keeps_history()
    {
        var past = AddTask(Today.AddDays(-1));
        var doneToday = AddTask(Today, done: true);
        var moved = AddTask(Today, originalDate: Today.AddDays(-3)); // việc cũ đã dời vào hôm nay
        var otherRule = AddTask(Today.AddDays(1), recurringId: Guid.NewGuid());
        AddTask(Today);
        AddTask(Today.AddDays(7));

        await _service.DeleteAsync(_rule.Id, Today, CancellationToken.None);

        Assert.Empty(_rules.All);
        Assert.Equal([past, doneToday, moved, otherRule], _tasks.All);
    }

    [Fact]
    public async Task Delete_without_today_keeps_every_task()
    {
        AddTask(Today);
        AddTask(Today.AddDays(3));

        await _service.DeleteAsync(_rule.Id, null, CancellationToken.None);

        Assert.Empty(_rules.All);
        Assert.Equal(2, _tasks.All.Count);
    }

    [Fact]
    public async Task Update_removes_upcoming_tasks_no_longer_on_the_schedule()
    {
        var friday = AddTask(Today);            // T6, vẫn khớp
        AddTask(Today.AddDays(1));              // T7, không còn khớp
        var monday = AddTask(Today.AddDays(3)); // T2, vẫn khớp

        var request = new SaveRecurringRequest(_rule.Title, [1, 5], null, Active: true, _rule.StartDate);
        await _service.UpdateAsync(_rule.Id, request, Today, CancellationToken.None);

        Assert.Equal([friday, monday], _tasks.All);
    }

    [Fact]
    public async Task Pausing_removes_all_upcoming_undone_tasks()
    {
        var past = AddTask(Today.AddDays(-2));
        AddTask(Today);
        AddTask(Today.AddDays(2));

        var request = new SaveRecurringRequest(_rule.Title, [.. _rule.Weekdays], null, Active: false, _rule.StartDate);
        await _service.UpdateAsync(_rule.Id, request, Today, CancellationToken.None);

        Assert.Equal([past], _tasks.All);
    }

    private sealed class FakeRules(RecurringTask rule) : IRecurringRepository
    {
        public List<RecurringTask> All { get; } = [rule];
        public Task<RecurringTask?> FindAsync(Guid id, CancellationToken ct) => Task.FromResult(All.FirstOrDefault(r => r.Id == id));
        public Task<RecurringTaskDto?> GetAsync(Guid id, CancellationToken ct) => Task.FromResult<RecurringTaskDto?>(null);
        public void Remove(RecurringTask r) => All.Remove(r);
        public Task SaveChangesAsync(CancellationToken ct) => Task.CompletedTask;
        public Task<List<RecurringTaskDto>> ListAsync(CancellationToken ct) => throw new NotSupportedException();
        public Task<List<RecurringTask>> ListActiveEntitiesAsync(CancellationToken ct) => throw new NotSupportedException();
        public Task<List<RecurringTask>> FindAllAsync(CancellationToken ct) => throw new NotSupportedException();
        public Task<int> NextOrderAsync(CancellationToken ct) => throw new NotSupportedException();
        public void Add(RecurringTask r) => throw new NotSupportedException();
    }

    // Lọc giống câu Where trong TaskRepository.FindUpcomingOfRuleAsync.
    private sealed class FakeTasks : ITaskRepository
    {
        public List<TaskItem> All { get; } = [];
        public Task<List<TaskItem>> FindUpcomingOfRuleAsync(Guid recurringId, DateOnly today, CancellationToken ct) =>
            Task.FromResult(All.Where(t => t.RecurringId == recurringId && !t.Done && t.Date >= today && t.OriginalDate == null).ToList());
        public void Remove(TaskItem task) => All.Remove(task);
        public Task SaveChangesAsync(CancellationToken ct) => throw new NotSupportedException();
        public Task<TaskDto?> GetAsync(Guid id, CancellationToken ct) => throw new NotSupportedException();
        public Task<List<TaskDto>> ListAsync(DateOnly from, DateOnly to, CancellationToken ct) => throw new NotSupportedException();
        public Task<List<TaskDto>> BacklogAsync(DateOnly today, CancellationToken ct) => throw new NotSupportedException();
        public Task<TaskItem?> FindAsync(Guid id, CancellationToken ct) => throw new NotSupportedException();
        public Task<List<TaskItem>> FindManyAsync(IReadOnlyCollection<Guid> ids, CancellationToken ct) => throw new NotSupportedException();
        public Task<List<TaskItem>> FindUndoneBeforeAsync(DateOnly today, CancellationToken ct) => throw new NotSupportedException();
        public Task<int> NextOrderAsync(DateOnly date, CancellationToken ct) => throw new NotSupportedException();
        public Task<HashSet<(Guid RecurringId, DateOnly Date)>> RecurringDatesAsync(DateOnly from, DateOnly to, CancellationToken ct) => throw new NotSupportedException();
        public Task<int> DeleteRangeAsync(DateOnly from, DateOnly to, CancellationToken ct) => throw new NotSupportedException();
        public void Add(TaskItem task) => throw new NotSupportedException();
    }
}
