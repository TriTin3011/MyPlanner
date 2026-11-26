import type { TFunction } from 'i18next'
import type { RecurrenceKind, RecurringTaskDto } from '../../api/types'
import { formatWeekdays } from './weekdays'

// Tuần thứ 5 nghĩa là "tuần cuối" (khớp Recurrence.LastWeek ở BE).
export const LAST_WEEK = 5

type RuleShape = Pick<RecurringTaskDto, 'weekdays' | 'kind' | 'monthDay' | 'monthWeek' | 'endDate'>

// Câu tóm tắt dưới tên quy tắc, ví dụ "T3, T5", "Ngày 29 mỗi tháng", "Thứ 7 tuần cuối mỗi tháng · đến 25/12".
// Hàm thuần: nhận t và locale làm tham số để test được mà không cần render.
export function describeRecurrence(rule: RuleShape, t: TFunction, locale: string): string {
  const kind: RecurrenceKind = rule.kind ?? 'weekly'
  const parts = [describePattern(kind, rule, t, locale)]
  if (rule.endDate) {
    // Ghép tay "dd/MM" (en: "MM/dd"): Intl của vi-VN cho "25-12", lệch với cách ghi ngày ở các màn khác.
    const [, mm, dd] = rule.endDate.split('-')
    const date = locale.startsWith('en') ? `${mm}/${dd}` : `${dd}/${mm}`
    parts.push(t('recurring.summary.until', { date }))
  }
  return parts.join(' · ')
}

function describePattern(kind: RecurrenceKind, rule: RuleShape, t: TFunction, locale: string) {
  if (kind === 'monthDay') return t('recurring.summary.monthDay', { day: rule.monthDay ?? 1 })
  if (kind === 'monthWeekday') {
    const weekday = rule.weekdays[0] ?? 1
    const week = rule.monthWeek ?? 1
    return t('recurring.summary.monthWeekday', {
      weekday: t(`recurring.weekdayName.d${weekday}` as 'recurring.weekdayName.d1'),
      ordinal: t(`recurring.ordinal.w${week}` as 'recurring.ordinal.w1'),
    })
  }
  return formatWeekdays(rule.weekdays, locale, t('recurring.everyDay'))
}
