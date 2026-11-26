import { Check, Flag, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { DeadlineDto } from '../api/types'
import { formatDayMonth } from '../lib/dates'

// Đường dẫn tới thẻ mục tiêu: trang Mục tiêu đọc ?goal=<id>, cuộn tới thẻ và sáng viền vài giây.
function goalHighlightHref(goalId: string) {
  return `/goals?goal=${encodeURIComponent(goalId)}`
}

// Dòng hạn dùng chung cho Lịch Hôm nay, cột ngày của Tuần và thẻ tháng của Năm (SPEC §5):
// "⚑ Hạn bước: <bước> · <mục tiêu>" hoặc "⚑ Hạn mục tiêu: <mục tiêu>". Ba trạng thái, đều do BE tính:
// sắp tới (nền xanh nhạt, ⚑), đã xong (gạch ngang, ✓), quá hạn (nền đỏ, ×, chữ "quá hạn").
// Cả dòng là link sang trang Mục tiêu. `showDate` thêm "dd/mm · " ở đầu (thẻ tháng của Năm cần, cột ngày thì không).
export function DeadlineRow({ deadline, showDate = false }: { deadline: DeadlineDto; showDate?: boolean }) {
  const { t } = useTranslation()
  const isStep = deadline.kind === 'step'
  const tone = deadline.done
    ? 'bg-accent-tint text-ink-muted line-through'
    : deadline.overdue
      ? 'bg-[var(--danger-bg)] text-danger'
      : 'bg-accent-tint text-primary-ink'
  const Icon = deadline.done ? Check : deadline.overdue ? X : Flag

  return (
    <li>
      <Link
        to={goalHighlightHref(deadline.goalId)}
        title={t('week.dayColumn.deadlineOpenTitle', { goal: deadline.goalTitle })}
        data-state={deadline.done ? 'done' : deadline.overdue ? 'overdue' : 'upcoming'}
        className={`flex items-start gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold transition-[filter] hover:brightness-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${tone}`}
      >
        <Icon size={13} strokeWidth={deadline.overdue && !deadline.done ? 3 : 2} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          {showDate && <span className="tabular-nums">{formatDayMonth(deadline.date)} · </span>}
          {isStep ? t('week.dayColumn.deadlineStep') : t('week.dayColumn.deadlineGoal')}: {deadline.title}
          {isStep && <span className="font-medium"> · {deadline.goalTitle}</span>}
          {deadline.overdue && <span> · {t('week.dayColumn.deadlineOverdue')}</span>}
          {deadline.done && <span className="sr-only">{t('week.dayColumn.deadlineDoneSr')}</span>}
        </span>
      </Link>
    </li>
  )
}
