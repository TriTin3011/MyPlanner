import { ChevronLeft, ChevronRight, Flag, Pencil } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { DayProgressDto, TaskDto } from '../../api/types'
import { AddTaskInput } from '../../components/AddTaskInput'
import { DeadlineRow } from '../../components/DeadlineRow'
import { NoteCollapsible } from '../../components/NoteCollapsible'
import { TaskItem, type TaskItemMenuActions } from '../../components/TaskItem'
import { INTL_LOCALE } from '../../i18n/languages'
import { addDays, getMonthCalendarGrid, parseDateKey, startOfWeek, type CalendarDay } from '../../lib/dates'
import { holidaysFromDateKey } from '../../lib/holidays'
import { lunarFromDateKey } from '../../lib/lunar'
import { useSettings } from '../../store/settings'
import { getWeekdays } from '../recurring/weekdays'
import { useDeadlines } from '../week/hooks'
import {
  useDayNote,
  useDayProgress,
  useReorderDayTasks,
  useSaveDayNote,
  useTasksRange,
  useToggleTask,
  useUpdateSubtask,
  useUpdateTaskTitle,
} from './hooks'
import { SortableTaskList } from './SortableTaskList'

interface PlanningCalendarBlockProps {
  today: string
  onAddTask: (title: string, date: string) => Promise<void>
  addPending: boolean
  // Menu ⋯ cho việc của ngày hôm nay trở đi (trang cấp, dùng chung với khối Việc hôm nay).
  menuFor?: (task: TaskDto) => TaskItemMenuActions
}

// Ô lịch vẽ tối đa 3 chấm (xong trước, chưa xong sau), phần dư hiện "+N" như bản tham chiếu.
const MAX_DOTS = 3

function formatDayMonthByLocale(dateStr: string, locale: string): string {
  const parts = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }).formatToParts(
    parseDateKey(dateStr),
  )
  return parts.map((p) => (p.type === 'literal' ? '/' : p.value)).join('')
}

function formatMonthPeriodLabel(year: number, month: number, locale: string, tMonthPeriod: (month: string, year: number) => string) {
  const dateObj = new Date(year, month - 1, 1)
  if (locale.toLowerCase().startsWith('vi')) {
    const monthNum = new Intl.DateTimeFormat(locale, { month: 'numeric' }).format(dateObj).replace(/\D/g, '') || String(month)
    return tMonthPeriod(monthNum, year)
  }
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(dateObj)
}

export function PlanningCalendarBlock({ today, onAddTask, addPending, menuFor }: PlanningCalendarBlockProps) {
  const { t } = useTranslation()
  const language = useSettings((s) => s.language)
  const locale = INTL_LOCALE[language]
  const weekdays = useMemo(() => getWeekdays(locale), [locale])
  const todayDate = useMemo(() => parseDateKey(today), [today])
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month')
  const [currentYear, setCurrentYear] = useState(todayDate.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(todayDate.getMonth() + 1)
  const [selectedDate, setSelectedDate] = useState(today)

  const tomorrow = useMemo(() => addDays(today, 1), [today])

  // Ngày đầu tuần đang xem ở chế độ Tuần (Thứ 2)
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today))

  // Tháng: lưới 42 ô (SPEC §6.6). Tuần: 7 ô bắt đầu từ Thứ 2.
  const calendarDays: CalendarDay[] = useMemo(() => {
    if (viewMode === 'month') return getMonthCalendarGrid(currentYear, currentMonth)
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(weekStart, i)
      return { date, dayNumber: parseDateKey(date).getDate(), isCurrentMonth: true }
    })
  }, [viewMode, currentYear, currentMonth, weekStart])

  const rangeFrom = calendarDays[0].date
  const rangeTo = calendarDays[calendarDays.length - 1].date

  // Số việc, số việc xong và cờ hạn của mỗi ô do BE tính (GET /dashboard/days); FE chỉ hiển thị.
  const { data: days = [] } = useDayProgress(rangeFrom, rangeTo)
  const progressByDate = useMemo(() => {
    const map: Record<string, DayProgressDto> = {}
    for (const d of days) map[d.date] = d
    return map
  }, [days])

  function prev() {
    if (viewMode === 'week') setWeekStart((w) => addDays(w, -7))
    else if (currentMonth === 1) {
      setCurrentMonth(12)
      setCurrentYear((y) => y - 1)
    } else setCurrentMonth((m) => m - 1)
  }

  function next() {
    if (viewMode === 'week') setWeekStart((w) => addDays(w, 7))
    else if (currentMonth === 12) {
      setCurrentMonth(1)
      setCurrentYear((y) => y + 1)
    } else setCurrentMonth((m) => m + 1)
  }

  function switchMode(mode: 'month' | 'week') {
    // Giữ ngữ cảnh: sang Tuần mở tuần của ngày đang chọn, sang Tháng mở tháng của nó
    if (mode === 'week') setWeekStart(startOfWeek(selectedDate))
    else {
      const sel = parseDateKey(selectedDate)
      setCurrentYear(sel.getFullYear())
      setCurrentMonth(sel.getMonth() + 1)
    }
    setViewMode(mode)
  }

  const fmt = (key: string) => formatDayMonthByLocale(key, locale)
  const periodLabel =
    viewMode === 'month'
      ? formatMonthPeriodLabel(currentYear, currentMonth, locale, (m, y) =>
          t('today.calendar.monthPeriod', { month: m, year: y }),
        )
      : t('today.calendar.weekPeriod', { from: fmt(rangeFrom), to: fmt(rangeTo) })

  // Ngày dạng YYYY-MM-DD so sánh chuỗi là đúng thứ tự thời gian.
  const selectedWeekday = weekdays[(parseDateKey(selectedDate).getDay() + 6) % 7].long

  return (
    <section aria-labelledby="planning-title" className="sketch p-3.5 lg:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="planning-title" className="font-display text-xl font-extrabold text-primary-ink">
          {t('today.calendar.title')}
        </h2>

        {/* Toggle Tháng / Tuần */}
        <div
          role="radiogroup"
          aria-label={t('today.calendar.viewModeAria')}
          className="flex sketch bg-[var(--surface)] p-0.5"
        >
          {(['month', 'week'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={viewMode === mode}
              onClick={() => switchMode(mode)}
              className={`rounded-md px-3 py-1 text-xs font-bold transition-colors ${
                viewMode === mode ? 'bg-primary text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t(mode === 'month' ? 'today.calendar.modeMonth' : 'today.calendar.modeWeek')}
            </button>
          ))}
        </div>
      </div>

      {/* Điều hướng tháng */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={prev}
          aria-label={viewMode === 'month' ? t('today.calendar.prevMonth') : t('today.calendar.prevWeek')}
          className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-accent-tint focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>

        <span className="font-display text-base font-bold text-ink">{periodLabel}</span>

        <button
          type="button"
          onClick={next}
          aria-label={viewMode === 'month' ? t('today.calendar.nextMonth') : t('today.calendar.nextWeek')}
          className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-accent-tint focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>

      {/* Lưới lịch */}
      <div role="grid" aria-label={t('today.calendar.gridAria', { period: periodLabel })} className="w-full">
        <div role="row" className="grid grid-cols-7 text-center">
          {weekdays.map((wd) => (
            <div key={wd.value} role="columnheader" className="py-1 text-xs font-bold text-ink-muted">
              {wd.short}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-0.5 pt-1 sm:gap-1">
          {calendarDays.map((day) => {
            const progress = progressByDate[day.date]
            const taskCount = progress?.tasksTotal ?? 0
            const doneCount = progress?.tasksDone ?? 0
            const isSelected = day.date === selectedDate
            const isToday = day.date === today
            const hasDeadline = progress?.hasDeadline ?? false
            // Âm lịch là phép đổi lịch thuần, không phụ thuộc dữ liệu, nên FE tự tính (SPEC §6.6).
            const lunar = lunarFromDateKey(day.date)
            const lunarParams = { day: lunar.day, month: lunar.month }
            const lunarText =
              lunar.day === 1
                ? t(lunar.leap ? 'today.calendar.lunarMonthStartLeap' : 'today.calendar.lunarMonthStart', lunarParams)
                : String(lunar.day)
            const lunarAria = t(lunar.leap ? 'today.calendar.lunarAriaLeap' : 'today.calendar.lunarAria', lunarParams)
            const holidays = holidaysFromDateKey(day.date)
            const holidayNames = holidays.map((h) => t(`today.calendar.holiday.${h.id}`)).join(', ')
            const isDayOff = holidays.some((h) => h.dayOff)
            // Lễ nghỉ: số ngày đỏ; lễ kỷ niệm: xanh. Ô đang chọn (nền xanh) và ô ngoài tháng giữ màu sẵn có.
            const holidayColor =
              holidays.length === 0 || isSelected || !day.isCurrentMonth
                ? ''
                : isDayOff
                  ? 'text-danger'
                  : 'text-primary'

            const dotCount = Math.min(taskCount, MAX_DOTS)
            const doneDots = Math.min(doneCount, dotCount)
            const extra = taskCount - dotCount

            return (
              <button
                key={day.date}
                type="button"
                role="gridcell"
                aria-selected={isSelected}
                aria-label={`${t(
                  hasDeadline ? 'today.calendar.cellAriaDeadline' : 'today.calendar.cellAria',
                  { date: fmt(day.date), count: taskCount },
                )}, ${lunarAria}${holidayNames ? `, ${holidayNames}` : ''}`}
                title={holidayNames || undefined}
                onClick={() => setSelectedDate(day.date)}
                className={`flex min-h-[54px] cursor-pointer flex-col items-center justify-start gap-0.5 rounded-xl px-0.5 pt-1.5 pb-1 text-center transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none sm:min-h-[60px] ${
                  isSelected
                    ? 'bg-primary text-white'
                    : isToday
                      ? 'bg-accent-soft text-ink'
                      : day.isCurrentMonth
                        ? 'text-ink hover:bg-accent-tint'
                        : 'text-ink-muted opacity-40 hover:bg-accent-tint'
                }`}
              >
                {/* Số ngày ở giữa, cờ hạn nhỏ như chỉ số trên. */}
                <span className="relative leading-none">
                  <span className={`text-sm font-bold sm:text-base ${isSelected ? 'text-white' : holidayColor}`}>
                    {day.dayNumber}
                  </span>
                  {hasDeadline && (
                    <Flag
                      size={9}
                      className={`absolute -top-1 -right-2.5 ${isSelected ? 'text-white' : 'text-danger'}`}
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  )}
                </span>
                {/* Ngày âm: chữ nhỏ, mờ; mùng 1 đậm hơn chút để thấy chỗ sang tháng âm mới. */}
                <span
                  aria-hidden="true"
                  className={`text-[8px] leading-none sm:text-[9px] ${
                    lunar.day === 1 ? 'font-bold opacity-80' : 'font-medium opacity-50'
                  }`}
                >
                  {lunarText}
                </span>
                {taskCount > 0 && (
                  <span aria-hidden="true" className="mt-auto flex items-center gap-[3px]">
                    {Array.from({ length: dotCount }, (_, i) => (
                      <span
                        key={i}
                        className={`inline-block size-[5px] rounded-full ${
                          i < doneDots
                            ? isSelected
                              ? 'bg-white'
                              : 'bg-primary-ink'
                            : isSelected
                              ? 'bg-white/45'
                              : 'bg-ink-muted/35'
                        }`}
                      />
                    ))}
                    {extra > 0 && (
                      <span className={`text-[9px] leading-none font-bold ${isSelected ? 'text-white' : 'text-ink-muted'}`}>
                        +{extra}
                      </span>
                    )}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* key theo ngày: đổi ngày thì panel dựng lại từ đầu (ghi chú, trạng thái sửa tên không dính sang ngày khác). */}
      <SelectedDayPanel
        key={selectedDate}
        date={selectedDate}
        today={today}
        weekday={selectedWeekday}
        dayLabel={fmt(selectedDate)}
        tomorrowLabel={fmt(tomorrow)}
        onPlanTomorrow={() => setSelectedDate(tomorrow)}
        onAddTask={onAddTask}
        addPending={addPending}
        menuFor={menuFor}
      />
    </section>
  )
}

interface SelectedDayPanelProps {
  date: string
  today: string
  weekday: string
  dayLabel: string
  tomorrowLabel: string
  onPlanTomorrow: () => void
  onAddTask: (title: string, date: string) => Promise<void>
  addPending: boolean
  menuFor?: (task: TaskDto) => TaskItemMenuActions
}

// Chi tiết ngày đang chọn: danh sách việc có tick, ⋯ và kéo thả; ô thêm việc; ghi chú ngày.
// Ngày đã qua chỉ cho tick xong/chưa xong (sửa quá khứ dễ làm sai thống kê), nên ẩn mọi thao tác khác.
function SelectedDayPanel({
  date,
  today,
  weekday,
  dayLabel,
  tomorrowLabel,
  onPlanTomorrow,
  onAddTask,
  addPending,
  menuFor,
}: SelectedDayPanelProps) {
  const { t } = useTranslation()
  const isToday = date === today
  const isPast = date < today

  const { data: rawTasks = [] } = useTasksRange(date, date)
  const tasks = useMemo(() => [...rawTasks].sort((a, b) => a.order - b.order), [rawTasks])
  const doneCount = tasks.filter((task) => task.done).length

  // Hôm nay đã có khối Việc hôm nay (kèm ghi chú) nên ở đây không tải ghi chú của hôm nay.
  const note = useDayNote(date, !isToday)
  const saveNote = useSaveDayNote()
  const toggleTask = useToggleTask()
  const updateTitle = useUpdateTaskTitle()
  const updateSubtask = useUpdateSubtask()
  const reorder = useReorderDayTasks(date)

  // Hạn mục tiêu/bước của đúng ngày đang chọn; Done/Overdue do BE tính theo `today` (SPEC §13.4).
  const { data: deadlines = [] } = useDeadlines(date, date, today)

  const holidays = holidaysFromDateKey(date)

  function renderTask(task: TaskDto, dragHandle?: ReactNode) {
    return (
      <TaskItem
        task={task}
        readOnly={isPast}
        dragHandle={dragHandle}
        pending={toggleTask.isPending && toggleTask.variables.id === task.id}
        renamePending={updateTitle.isPending && updateTitle.variables.task.id === task.id}
        pendingSubtaskId={updateSubtask.isPending ? updateSubtask.variables.subtaskId : undefined}
        onToggle={(id, done) => {
          toggleTask.reset()
          toggleTask.mutate({ id, done })
        }}
        onRename={async (item, title) => {
          await updateTitle.mutateAsync({ task: item, title })
        }}
        onToggleSubtask={async (item, subtaskId, done) => {
          await updateSubtask.mutateAsync({ task: item, subtaskId, done })
        }}
        menu={isPast ? undefined : menuFor?.(task)}
      />
    )
  }

  const noteContent = note.data?.content ?? ''

  return (
    <div className="mt-5 border-t border-[var(--line)] pt-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-base font-bold text-ink">
          {isToday
            ? t('today.calendar.selectedTodayHeading', { date: dayLabel, done: doneCount, total: tasks.length })
            : t('today.calendar.selectedDayHeading', {
                weekday,
                date: dayLabel,
                done: doneCount,
                total: tasks.length,
              })}
        </h3>
        <button type="button" onClick={onPlanTomorrow} className="text-xs font-bold text-primary hover:underline">
          {t('today.calendar.planTomorrow', { date: tomorrowLabel })}
        </button>
      </div>

      {holidays.length > 0 && (
        <p className="mb-2 flex flex-wrap gap-1.5">
          {holidays.map((h) => (
            <span
              key={h.id}
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                h.dayOff ? 'bg-danger-bg text-danger' : 'bg-accent-soft text-primary'
              }`}
            >
              {t(`today.calendar.holiday.${h.id}`)}
            </span>
          ))}
        </p>
      )}

      {deadlines.length > 0 && (
        <ul className="mb-2 space-y-1.5" aria-label={t('today.calendar.deadlinesAria')}>
          {deadlines.map((d) => (
            <DeadlineRow key={`${d.kind}-${d.goalId}-${d.title}`} deadline={d} />
          ))}
        </ul>
      )}

      {isToday ? (
        <p className="text-xs text-ink-muted">
          {t('today.calendar.todayHintBefore')}
          <strong>{t('today.calendar.todayHintStrong')}</strong>
          {t('today.calendar.todayHintAfter')}
        </p>
      ) : (
        <div>
          {isPast && <p className="mb-1 text-xs text-ink-muted">{t('today.calendar.pastDayHint')}</p>}

          {tasks.length === 0 ? (
            <p className="py-1 text-xs text-ink-muted">{t('today.calendar.emptyDay')}</p>
          ) : isPast ? (
            <div>{tasks.map((task) => <div key={task.id}>{renderTask(task)}</div>)}</div>
          ) : (
            <SortableTaskList
              tasks={tasks}
              onReorder={(ids) => {
                reorder.reset()
                reorder.mutate(ids)
              }}
              renderItem={(task, handle) => renderTask(task, handle)}
            />
          )}

          {(toggleTask.isError || reorder.isError) && (
            <p role="alert" className="mt-2 text-xs font-semibold text-danger">
              {t('today.calendar.updateError')}
            </p>
          )}

          {!isPast && (
            <div className="mt-2">
              <AddTaskInput
                placeholder={t('today.calendar.addForDayPlaceholder', { date: dayLabel })}
                pending={addPending}
                onAdd={(title) => onAddTask(title, date)}
              />
            </div>
          )}

          {isPast ? (
            noteContent.trim() && (
              <div className="mt-4 border-t border-[var(--line)] pt-3">
                <p className="flex items-center gap-1.5 text-sm font-bold text-ink-muted">
                  <Pencil size={15} className="text-primary" aria-hidden="true" />
                  {t('today.calendar.noteLabel', { date: dayLabel })}
                </p>
                <p className="mt-1.5 text-sm whitespace-pre-wrap text-ink">{noteContent}</p>
              </div>
            )
          ) : (
            // Chờ ghi chú tải xong mới dựng: NoteCollapsible chỉ đọc nội dung ban đầu để quyết định mở sẵn hay không.
            note.isSuccess && (
              <NoteCollapsible
                label={t('today.calendar.noteLabel', { date: dayLabel })}
                placeholder={t('today.calendar.notePlaceholder')}
                textareaPlaceholder={t('today.calendar.noteTextareaPlaceholder')}
                initialContent={noteContent}
                onSave={(content) => saveNote.mutateAsync({ date, content }).then(() => undefined)}
              />
            )
          )}
        </div>
      )}
    </div>
  )
}
