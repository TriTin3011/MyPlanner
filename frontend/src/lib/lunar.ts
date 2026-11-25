// Đổi dương lịch sang âm lịch Việt Nam (thuật toán của Hồ Ngọc Đức, tính theo múi giờ UTC+7).
// Hàm thuần, không phụ thuộc dữ liệu người dùng nên tính ở FE (SPEC §6.6). Âm lịch Việt Nam lệch
// âm lịch Trung Quốc ở vài năm vì điểm sóc được tính theo giờ Hà Nội, nên không dùng Intl 'chinese'.

export interface LunarDate {
  day: number
  month: number
  year: number
  leap: boolean
}

const TIME_ZONE = 7
const { floor, sin, PI } = Math
const DR = PI / 180

// Số ngày Julius của một ngày dương lịch.
function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = floor((14 - mm) / 12)
  const y = yy + 4800 - a
  const m = mm + 12 * a - 3
  let jd = dd + floor((153 * m + 2) / 5) + 365 * y + floor(y / 4) - floor(y / 100) + floor(y / 400) - 32045
  if (jd < 2299161) jd = dd + floor((153 * m + 2) / 5) + 365 * y + floor(y / 4) - 32083
  return jd
}

// Thời điểm điểm sóc (trăng mới) thứ k tính từ 1/1/1900, theo ngày Julius.
function newMoon(k: number): number {
  const T = k / 1236.85
  const T2 = T * T
  const T3 = T2 * T
  let jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3
  jd1 += 0.00033 * sin((166.56 + 132.87 * T - 0.009173 * T2) * DR)
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3
  // Giữ đúng dạng `c1 = c1 - a + b` của công thức gốc (viết `c1 -= a + b` sẽ đổi dấu b).
  let c1 = (0.1734 - 0.000393 * T) * sin(M * DR) + 0.0021 * sin(2 * DR * M)
  c1 = c1 - 0.4068 * sin(Mpr * DR) + 0.0161 * sin(DR * 2 * Mpr)
  c1 = c1 - 0.0004 * sin(DR * 3 * Mpr)
  c1 = c1 + 0.0104 * sin(DR * 2 * F) - 0.0051 * sin(DR * (M + Mpr))
  c1 = c1 - 0.0074 * sin(DR * (M - Mpr)) + 0.0004 * sin(DR * (2 * F + M))
  c1 = c1 - 0.0004 * sin(DR * (2 * F - M)) - 0.0006 * sin(DR * (2 * F + Mpr))
  c1 = c1 + 0.001 * sin(DR * (2 * F - Mpr)) + 0.0005 * sin(DR * (2 * Mpr + M))
  const deltaT =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2
  return jd1 + c1 - deltaT
}

// Kinh độ mặt trời (radian) tại ngày Julius jdn.
function sunLongitude(jdn: number): number {
  const T = (jdn - 2451545.0) / 36525
  const T2 = T * T
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * sin(DR * M)
  DL += (0.019993 - 0.000101 * T) * sin(DR * 2 * M) + 0.00029 * sin(DR * 3 * M)
  let L = (L0 + DL) * DR
  L -= PI * 2 * floor(L / (PI * 2))
  return L
}

// Cung hoàng đạo (0..11) của mặt trời lúc nửa đêm đầu ngày, giờ địa phương.
function sunSector(dayNumber: number): number {
  return floor((sunLongitude(dayNumber - 0.5 - TIME_ZONE / 24) / PI) * 6)
}

function newMoonDay(k: number): number {
  return floor(newMoon(k) + 0.5 + TIME_ZONE / 24)
}

// Ngày bắt đầu tháng 11 âm (tháng chứa Đông chí) của năm yy.
function lunarMonth11(yy: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021
  const k = floor(off / 29.530588853)
  const nm = newMoonDay(k)
  return sunSector(nm) >= 9 ? newMoonDay(k - 1) : nm
}

// Vị trí tháng nhuận (tính từ tháng 11) trong năm có 13 tháng: tháng đầu tiên không chứa trung khí.
function leapMonthOffset(a11: number): number {
  const k = floor((a11 - 2415021.076998695) / 29.530588853 + 0.5)
  let i = 1
  let arc = sunSector(newMoonDay(k + i))
  let last: number
  do {
    last = arc
    i++
    arc = sunSector(newMoonDay(k + i))
  } while (arc !== last && i < 14)
  return i - 1
}

export function solarToLunar(dd: number, mm: number, yy: number): LunarDate {
  const dayNumber = jdFromDate(dd, mm, yy)
  const k = floor((dayNumber - 2415021.076998695) / 29.530588853)
  let monthStart = newMoonDay(k + 1)
  if (monthStart > dayNumber) monthStart = newMoonDay(k)

  let a11 = lunarMonth11(yy)
  let b11 = a11
  let year: number
  if (a11 >= monthStart) {
    year = yy
    a11 = lunarMonth11(yy - 1)
  } else {
    year = yy + 1
    b11 = lunarMonth11(yy + 1)
  }

  const day = dayNumber - monthStart + 1
  const diff = floor((monthStart - a11) / 29)
  let leap = false
  let month = diff + 11
  if (b11 - a11 > 365) {
    const leapDiff = leapMonthOffset(a11)
    if (diff >= leapDiff) {
      month = diff + 10
      if (diff === leapDiff) leap = true
    }
  }
  if (month > 12) month -= 12
  if (month >= 11 && diff < 4) year -= 1
  return { day, month, year, leap }
}

// Nhận khoá ngày 'YYYY-MM-DD' như phần còn lại của app.
export function lunarFromDateKey(key: string): LunarDate {
  const [y, m, d] = key.split('-').map(Number)
  return solarToLunar(d, m, y)
}
