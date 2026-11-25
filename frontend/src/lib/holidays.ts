// Ngày lễ Việt Nam hiển thị trên lịch kế hoạch (SPEC §6.6). Cũng như âm lịch, đây là phép tra
// theo ngày, không phụ thuộc dữ liệu người dùng, nên FE tự tính. Tên lễ nằm ở i18n `holidays.<id>`.
import { addDays } from './dates'
import { lunarFromDateKey } from './lunar'

// Union để t(`today.calendar.holiday.${id}`) vẫn được kiểm khoá lúc biên dịch.
export type HolidayId =
  | 'newYear' | 'partyFounding' | 'valentine' | 'womensDay' | 'reunificationDay' | 'labourDay'
  | 'childrensDay' | 'nationalDay' | 'vnWomensDay' | 'teachersDay' | 'armyDay' | 'christmas'
  | 'tetEve' | 'tet1' | 'tet2' | 'tet3' | 'lanternFestival' | 'hungKings' | 'buddhaBirthday'
  | 'doubleFifth' | 'vuLan' | 'midAutumn' | 'kitchenGods'

export interface Holiday {
  id: HolidayId
  /** Ngày nghỉ lễ chính thức (Bộ luật Lao động); còn lại là ngày kỷ niệm. */
  dayOff: boolean
}

// Dương lịch, khoá 'MM-DD'.
const SOLAR: Record<string, Holiday> = {
  '01-01': { id: 'newYear', dayOff: true },
  '02-03': { id: 'partyFounding', dayOff: false },
  '02-14': { id: 'valentine', dayOff: false },
  '03-08': { id: 'womensDay', dayOff: false },
  '04-30': { id: 'reunificationDay', dayOff: true },
  '05-01': { id: 'labourDay', dayOff: true },
  '06-01': { id: 'childrensDay', dayOff: false },
  '09-02': { id: 'nationalDay', dayOff: true },
  '10-20': { id: 'vnWomensDay', dayOff: false },
  '11-20': { id: 'teachersDay', dayOff: false },
  '12-22': { id: 'armyDay', dayOff: false },
  '12-25': { id: 'christmas', dayOff: false },
}

// Âm lịch, khoá 'tháng-ngày'; không áp cho tháng nhuận.
const LUNAR: Record<string, Holiday> = {
  '1-1': { id: 'tet1', dayOff: true },
  '1-2': { id: 'tet2', dayOff: true },
  '1-3': { id: 'tet3', dayOff: true },
  '1-15': { id: 'lanternFestival', dayOff: false },
  '3-10': { id: 'hungKings', dayOff: true },
  '4-15': { id: 'buddhaBirthday', dayOff: false },
  '5-5': { id: 'doubleFifth', dayOff: false },
  '7-15': { id: 'vuLan', dayOff: false },
  '8-15': { id: 'midAutumn', dayOff: false },
  '12-23': { id: 'kitchenGods', dayOff: false },
}

export function holidaysFromDateKey(key: string): Holiday[] {
  const result: Holiday[] = []
  const solar = SOLAR[key.slice(5)]
  if (solar) result.push(solar)

  const lunar = lunarFromDateKey(key)
  if (!lunar.leap) {
    const l = LUNAR[`${lunar.month}-${lunar.day}`]
    if (l) result.push(l)
    // Giao thừa: ngày cuối tháng Chạp (29 hoặc 30), tức hôm sau là mùng 1 Tết.
    if (lunar.month === 12) {
      const next = lunarFromDateKey(addDays(key, 1))
      if (next.day === 1 && next.month === 1) result.push({ id: 'tetEve', dayOff: true })
    }
  }
  return result
}
