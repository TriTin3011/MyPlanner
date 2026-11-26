import { describe, expect, it } from 'vitest'
import i18n from '../../i18n'
import { describeRecurrence } from './describeRecurrence'

const vi = i18n.getFixedT('vi')
const en = i18n.getFixedT('en')

const base = { weekdays: [] as number[], kind: 'weekly' as const, monthDay: null, monthWeek: null, endDate: null }

describe('describeRecurrence', () => {
  it('lists short weekdays for weekly rules', () => {
    expect(describeRecurrence({ ...base, weekdays: [2, 4, 5, 6] }, vi, 'vi-VN')).toBe('T3, T5, T6, T7')
    expect(describeRecurrence({ ...base, weekdays: [7] }, vi, 'vi-VN')).toBe('CN')
  })

  it('says every day and appends the end date', () => {
    const rule = { ...base, weekdays: [1, 2, 3, 4, 5, 6, 7], endDate: '2026-12-25' }
    expect(describeRecurrence(rule, vi, 'vi-VN')).toBe('Mỗi ngày · đến 25/12')
  })

  it('describes a day of the month', () => {
    expect(describeRecurrence({ ...base, kind: 'monthDay', monthDay: 29 }, vi, 'vi-VN')).toBe('Ngày 29 mỗi tháng')
  })

  it('describes the nth or last weekday of the month', () => {
    const last = { ...base, kind: 'monthWeekday' as const, weekdays: [6], monthWeek: 5 }
    expect(describeRecurrence(last, vi, 'vi-VN')).toBe('Thứ 7 tuần cuối mỗi tháng')
    expect(describeRecurrence({ ...last, weekdays: [1], monthWeek: 2 }, en, 'en-US')).toBe(
      'The second Monday of every month',
    )
  })

  it('treats a missing kind as weekly (older data)', () => {
    expect(describeRecurrence({ ...base, kind: undefined, weekdays: [1] }, vi, 'vi-VN')).toBe('T2')
  })
})
