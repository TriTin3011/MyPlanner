import { describe, expect, it } from 'vitest'
import { holidaysFromDateKey } from './holidays'

const ids = (key: string) => holidaysFromDateKey(key).map((h) => h.id)

describe('holidaysFromDateKey', () => {
  it.each([
    ['2026-09-02', ['nationalDay']],
    ['2026-11-20', ['teachersDay']],
    ['2026-04-30', ['reunificationDay']],
    // Âm lịch
    ['2026-02-17', ['tet1']],
    ['2025-10-06', ['midAutumn']],
    ['2025-04-07', ['hungKings']],
    // Giao thừa Bính Ngọ: 29 tháng Chạp vì tháng Chạp năm Ất Tỵ chỉ có 29 ngày
    ['2026-02-16', ['tetEve']],
    ['2026-11-25', []],
  ])('%s', (key, expected) => {
    expect(ids(key)).toEqual(expected)
  })

  it('đánh dấu ngày nghỉ chính thức', () => {
    expect(holidaysFromDateKey('2026-09-02')[0].dayOff).toBe(true)
    expect(holidaysFromDateKey('2026-11-20')[0].dayOff).toBe(false)
  })

  it('không tính lễ âm lịch hai lần trong tháng nhuận (2020 nhuận tháng 4)', () => {
    expect(ids('2020-05-07')).toEqual(['buddhaBirthday'])
    expect(ids('2020-06-06')).toEqual([])
  })
})
