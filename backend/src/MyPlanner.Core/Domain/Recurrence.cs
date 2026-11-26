using MyPlanner.Core.Entities;

namespace MyPlanner.Core.Domain;

// Quy tắc sinh việc lặp lại (SPEC §12.2), tách thành hàm thuần để test không cần DB.
public static class Recurrence
{
    // Chỉ sinh tối đa 7 ngày sau hôm nay để không tạo việc rác.
    public const int HorizonDays = 7;

    // MonthWeek = 5 nghĩa là "tuần cuối tháng" (tháng có 4 hay 5 lần thứ đó đều lấy lần cuối).
    public const int LastWeek = 5;

    // Trả các ngày trong [from, to] mà rule cần có Task nhưng chưa có.
    // existingDates: các ngày đã có Task mang recurringId này (kể cả đã xong).
    public static IEnumerable<DateOnly> DatesToCreate(
        RecurringTask rule, DateOnly from, DateOnly to, DateOnly today, IReadOnlySet<DateOnly> existingDates)
    {
        if (!rule.Active) yield break;
        var last = Metrics.Min(to, today.AddDays(HorizonDays));
        if (rule.EndDate is { } end) last = Metrics.Min(last, end);
        for (var day = Metrics.Max(from, rule.StartDate); day <= last; day = day.AddDays(1))
        {
            if (!Matches(rule, day)) continue;
            if (rule.SkippedDates.Contains(day)) continue;
            if (existingDates.Contains(day)) continue;
            yield return day;
        }
    }

    // Ngày `day` có thuộc lịch của rule không (chỉ xét kiểu lặp, không xét StartDate/EndDate).
    public static bool Matches(RecurringTask rule, DateOnly day) => rule.Kind switch
    {
        RecurrenceKind.MonthDay => rule.MonthDay is { } n
            && day.Day == Math.Min(n, DateTime.DaysInMonth(day.Year, day.Month)),
        RecurrenceKind.MonthWeekday => rule.MonthWeek is { } week
            && rule.Weekdays.Contains(WeekKeys.IsoWeekday(day))
            && (week == LastWeek ? day.AddDays(7).Month != day.Month : (day.Day - 1) / 7 + 1 == week),
        _ => rule.Weekdays.Contains(WeekKeys.IsoWeekday(day)),
    };
}
