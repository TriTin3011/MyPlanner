// Ghi bảng ra chuỗi CSV theo RFC 4180, mở được bằng Excel và Google Sheets.

// Ô bắt đầu bằng = + - @ (hoặc tab, xuống dòng) bị Excel hiểu là công thức. Tên việc do người dùng gõ,
// nên thêm dấu ' phía trước để Excel hiện nguyên chữ thay vì chạy công thức (CSV injection).
const FORMULA_START = /^[=+\-@\t\r]/

function escapeCell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

// BOM ở đầu để Excel trên Windows đọc đúng UTF-8 (không có thì chữ tiếng Việt bị vỡ).
export function toCsv(rows: readonly (readonly string[])[]): string {
  return '﻿' + rows.map((row) => row.map(escapeCell).join(',')).join('\r\n') + '\r\n'
}
