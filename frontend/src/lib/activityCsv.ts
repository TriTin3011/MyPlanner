import type { TFunction } from 'i18next'
import type { BackupDto } from '../api/types'
import { getTaskTags } from '../components/taskTags'
import { toCsv } from './csv'

// Dựng file CSV "nhật ký hoạt động" từ bản sao lưu (SPEC §14.3): mỗi dòng là một việc hoặc một lượt tick thói quen,
// xếp theo ngày. Chỉ để xem trong Excel/Sheets; nhập lại vẫn dùng file .json vì CSV phẳng không giữ được
// mục tiêu có bước, việc lặp lại, ghi chú. Hàm thuần: không gọi API, nhận `t` để đặt tiêu đề cột theo ngôn ngữ.
export function buildActivityCsv(backup: BackupDto, t: TFunction): string {
  const tagLabels = getTaskTags(t)
  const habitTitles = new Map(backup.habits.map((h) => [h.id, h.title]))

  type Row = { date: string; kind: 0 | 1; order: number; cells: string[] }
  const rows: Row[] = [
    ...backup.tasks.map((task) => ({
      date: task.date,
      kind: 0 as const,
      order: task.order,
      cells: [
        task.date,
        t('backup.csv.kindTask'),
        task.title,
        task.done ? t('backup.csv.done') : t('backup.csv.notDone'),
        task.tags.map((tag) => tagLabels[tag]?.label ?? tag).join('; '),
      ],
    })),
    ...backup.habitLogs.map((log, i) => ({
      date: log.date,
      kind: 1 as const,
      order: i,
      cells: [
        log.date,
        t('backup.csv.kindHabit'),
        habitTitles.get(log.habitId) ?? '',
        t('backup.csv.done'),
        '',
      ],
    })),
  ]
  // Ngày YYYY-MM-DD so sánh chuỗi là đúng thứ tự; cùng ngày thì việc trước, thói quen sau.
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.kind - b.kind || a.order - b.order)

  const header = [
    t('backup.csv.date'),
    t('backup.csv.kind'),
    t('backup.csv.title'),
    t('backup.csv.status'),
    t('backup.csv.tags'),
  ]
  return toCsv([header, ...rows.map((r) => r.cells)])
}
