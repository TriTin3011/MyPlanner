import { describe, expect, it } from 'vitest'
import { lunarFromDateKey } from './lunar'

describe('lunarFromDateKey', () => {
  it.each([
    // Mùng 1 Tết các năm gần đây
    ['2024-02-10', { day: 1, month: 1, year: 2024, leap: false }],
    ['2025-01-29', { day: 1, month: 1, year: 2025, leap: false }],
    ['2026-02-17', { day: 1, month: 1, year: 2026, leap: false }],
    // Ngày cuối năm âm: 30 Tết Ất Tỵ
    ['2026-02-16', { day: 29, month: 12, year: 2025, leap: false }],
    // Trung thu 2025 (15/8 âm)
    ['2025-10-06', { day: 15, month: 8, year: 2025, leap: false }],
  ])('%s', (key, expected) => {
    expect(lunarFromDateKey(key)).toEqual(expected)
  })

  it('nhận ra tháng nhuận (năm 2023 nhuận tháng 2, năm 2025 nhuận tháng 6)', () => {
    expect(lunarFromDateKey('2023-03-22')).toEqual({ day: 1, month: 2, year: 2023, leap: true })
    expect(lunarFromDateKey('2023-02-20')).toEqual({ day: 1, month: 2, year: 2023, leap: false })
    expect(lunarFromDateKey('2025-07-25')).toEqual({ day: 1, month: 6, year: 2025, leap: true })
  })

  it('năm 1985: Tết Việt Nam sớm hơn Tết Trung Quốc một tháng', () => {
    // Âm lịch Việt Nam theo giờ UTC+7 nên Tết Ất Sửu là 21/1/1985 (Trung Quốc là 20/2/1985).
    expect(lunarFromDateKey('1985-01-21')).toEqual({ day: 1, month: 1, year: 1985, leap: false })
  })
})
