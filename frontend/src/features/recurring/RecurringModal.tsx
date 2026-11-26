import { LoaderCircle, Plus, Repeat, X } from 'lucide-react'
import { type FormEvent, useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { RecurrenceKind, RecurringTaskDto, SaveRecurringRequest, TaskTag } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { Modal } from '../../components/Modal'
import { getTaskTags, TAG_ORDER } from '../../components/taskTags'
import { INTL_LOCALE } from '../../i18n/languages'
import { useSettings } from '../../store/settings'
import { SortableTaskList } from '../today/SortableTaskList'
import { describeRecurrence, LAST_WEEK } from './describeRecurrence'
import {
  useCreateRecurring,
  useDeleteRecurring,
  useRecurring,
  useReorderRecurring,
  useUpdateRecurring,
} from './hooks'
import { getWeekdays } from './weekdays'

interface RecurringModalProps {
  open: boolean
  today: string
  onClose: () => void
}

const KINDS: RecurrenceKind[] = ['weekly', 'monthDay', 'monthWeekday']
const ALL_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7]

// Chip chọn (Lặp theo, thứ, mức ưu tiên): đang chọn tô xanh đậm, còn lại xanh nhạt.
function chipClass(selected: boolean) {
  return `min-h-11 cursor-pointer rounded-xl px-3 text-sm font-bold focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none ${
    selected ? 'bg-primary text-white' : 'bg-accent-tint text-primary-ink hover:brightness-95'
  }`
}

const inputClass =
  'sketch min-h-11 w-full bg-surface px-3 text-base focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none'

export function RecurringModal({ open, today, onClose }: RecurringModalProps) {
  const { t } = useTranslation()
  const language = useSettings((s) => s.language)
  const locale = INTL_LOCALE[language]
  const taskTags = getTaskTags(t)
  const rules = useRecurring()
  const create = useCreateRecurring(today)
  const update = useUpdateRecurring(today)
  const remove = useDeleteRecurring(today)
  const reorder = useReorderRecurring()
  // null: đang thêm mới; còn lại: đang sửa quy tắc này.
  const [editing, setEditing] = useState<RecurringTaskDto | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  // Đổi key để form mount lại với giá trị ban đầu mới (thay vì đồng bộ state bằng useEffect).
  const [formKey, setFormKey] = useState(0)

  function resetForm() {
    setEditing(null)
    setFormKey((k) => k + 1)
  }

  function startEdit(rule: RecurringTaskDto) {
    setEditing(rule)
    setFormKey((k) => k + 1)
  }

  async function handleSave(request: SaveRecurringRequest) {
    if (editing) await update.mutateAsync({ id: editing.id, request })
    else await create.mutateAsync(request)
    resetForm()
  }

  const busyId = remove.isPending ? remove.variables : undefined
  const listError = remove.isError || reorder.isError

  return (
    <Modal open={open} title={t('recurring.title')} onClose={onClose}>
      <p className="mb-4 text-sm text-ink-muted">{t('recurring.description')}</p>

      <section aria-label={t('recurring.listAria')}>
        {rules.isPending && (
          <p role="status" className="flex items-center gap-2 py-4 text-sm font-semibold text-ink-muted">
            <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            {t('recurring.loading')}
          </p>
        )}
        {rules.isError && (
          <p role="alert" className="rounded-lg bg-[var(--danger-bg)] px-3 py-2 text-sm font-bold text-danger">
            {t('recurring.loadError')}
          </p>
        )}
        {rules.data && rules.data.length === 0 && <EmptyState text={t('recurring.empty')} />}
        {listError && (
          <p role="alert" className="mb-2 rounded-lg bg-[var(--danger-bg)] px-3 py-2 text-sm font-bold text-danger">
            {t('recurring.saveChangesError')}
          </p>
        )}
        {rules.data && rules.data.length > 0 && (
          <div className="[&>div:not(:last-of-type)]:border-b-2 [&>div:not(:last-of-type)]:border-dashed [&>div]:border-[var(--line)]">
            <SortableTaskList
              tasks={rules.data}
              disabled={reorder.isPending}
              onReorder={(ids) => reorder.mutate(ids)}
              renderItem={(rule, dragHandle) => {
                const busy = busyId === rule.id
                const confirming = confirmDeleteId === rule.id
                const isEditing = editing?.id === rule.id
                return (
                  <div
                    className={`flex min-w-0 items-center gap-2 rounded-lg py-1.5 pl-1 ${isEditing ? 'bg-accent-tint/60' : ''}`}
                  >
                    <Repeat size={18} className="shrink-0 text-primary" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => startEdit(rule)}
                      aria-label={t('recurring.editRule', { title: rule.title })}
                      className="min-w-0 flex-1 cursor-pointer rounded-lg py-1 text-left focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                      <span
                        className={`block [overflow-wrap:anywhere] font-bold ${rule.active ? 'text-ink' : 'text-ink-muted line-through'}`}
                      >
                        {rule.title}
                      </span>
                      <span className="block text-xs font-semibold text-ink-muted">
                        {describeRecurrence(rule, t, locale)}
                      </span>
                    </button>
                    {!rule.active && (
                      <span className="shrink-0 rounded-full bg-[var(--line)] px-2 py-0.5 text-xs font-bold text-ink-muted">
                        {t('recurring.paused')}
                      </span>
                    )}
                    {rule.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${taskTags[tag].className}`}
                      >
                        {taskTags[tag].label}
                      </span>
                    ))}

                    {confirming ? (
                      <span className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            await remove.mutateAsync(rule.id).catch(() => undefined)
                            setConfirmDeleteId(null)
                            if (isEditing) resetForm()
                          }}
                          className="min-h-11 cursor-pointer rounded-lg bg-danger px-3 text-sm font-bold text-white hover:opacity-90 focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-50"
                        >
                          {busy ? (
                            <LoaderCircle size={14} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                          ) : (
                            t('common.delete')
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-bold text-ink-muted hover:bg-accent-tint focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                        >
                          {t('common.cancel')}
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rule.id)}
                        aria-label={t('recurring.deleteRule', { title: rule.title })}
                        title={t('recurring.confirmDelete')}
                        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-ink-muted hover:bg-[var(--danger-bg)] hover:text-danger focus-visible:ring-2 focus-visible:ring-danger focus-visible:outline-none md:size-9"
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    )}
                    {dragHandle}
                  </div>
                )
              }}
            />
          </div>
        )}
      </section>

      <RecurringForm
        key={formKey}
        initial={editing}
        today={today}
        pending={create.isPending || update.isPending}
        onSave={handleSave}
        onCancelEdit={editing ? resetForm : undefined}
      />
    </Modal>
  )
}

type Priority = 'normal' | TaskTag

// Mỗi quy tắc chọn MỘT mức ưu tiên; dữ liệu cũ có cả hai tag thì "Gấp" thắng.
function priorityOf(tags: TaskTag[]): Priority {
  return TAG_ORDER.find((tag) => tags.includes(tag)) ?? 'normal'
}

interface RecurringFormProps {
  initial: RecurringTaskDto | null
  today: string
  pending: boolean
  onSave: (request: SaveRecurringRequest) => Promise<void>
  onCancelEdit?: () => void
}

function RecurringForm({ initial, today, pending, onSave, onCancelEdit }: RecurringFormProps) {
  const { t } = useTranslation()
  const language = useSettings((s) => s.language)
  const locale = INTL_LOCALE[language]
  const weekdayOptions = useMemo(() => getWeekdays(locale), [locale])
  const taskTags = getTaskTags(t)
  const initialKind = initial?.kind ?? 'weekly'
  const [title, setTitle] = useState(initial?.title ?? '')
  const [kind, setKind] = useState<RecurrenceKind>(initialKind)
  // Mỗi kiểu giữ state riêng để đổi qua lại giữa các kiểu không làm mất lựa chọn đã bấm.
  const [weekdays, setWeekdays] = useState<number[]>(initialKind === 'weekly' ? (initial?.weekdays ?? []) : [])
  const [monthDay, setMonthDay] = useState(initial?.monthDay ?? Number(today.slice(8, 10)))
  const [monthWeek, setMonthWeek] = useState(initial?.monthWeek ?? 1)
  const [monthWeekday, setMonthWeekday] = useState(
    initialKind === 'monthWeekday' ? (initial?.weekdays[0] ?? 1) : 1,
  )
  const [startDate, setStartDate] = useState(initial?.startDate ?? today)
  const [endDate, setEndDate] = useState(initial?.endDate ?? '')
  const [priority, setPriority] = useState<Priority>(priorityOf(initial?.tags ?? []))
  const [active, setActive] = useState(initial?.active ?? true)
  const [error, setError] = useState<string | null>(null)
  const titleId = useId()
  const startId = useId()
  const endId = useId()
  const monthDayId = useId()
  const monthWeekId = useId()
  const monthWeekdayId = useId()
  const endHintId = useId()
  const trimmed = title.trim()
  const endValid = !endDate || endDate >= startDate
  const canSubmit = trimmed.length > 0 && (kind !== 'weekly' || weekdays.length > 0) && endValid && !pending

  function toggleWeekday(value: number) {
    setWeekdays((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSubmit) return
    setError(null)
    try {
      await onSave({
        title: trimmed,
        kind,
        weekdays:
          kind === 'weekly' ? [...weekdays].sort((a, b) => a - b) : kind === 'monthWeekday' ? [monthWeekday] : [],
        monthDay: kind === 'monthDay' ? monthDay : null,
        monthWeek: kind === 'monthWeekday' ? monthWeek : null,
        tags: priority === 'normal' ? [] : [priority],
        active,
        startDate,
        endDate: endDate || null,
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('common.saveError'))
    }
  }

  const labelClass = 'mb-1 block text-sm font-bold text-ink'

  return (
    <form onSubmit={submit} aria-busy={pending} className="sketch mt-5 space-y-4 bg-surface p-3.5 lg:p-5">
      <h3 className="font-display text-lg font-extrabold text-primary-ink">
        {initial ? t('recurring.editTitle') : t('recurring.addTitle')}
      </h3>

      <div>
        <label htmlFor={titleId} className="sr-only">
          {t('recurring.nameLabel')}
        </label>
        <input
          id={titleId}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('recurring.namePlaceholder')}
          maxLength={500}
          className={inputClass}
        />
      </div>

      <fieldset>
        <legend className={labelClass}>{t('recurring.patternLegend')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {KINDS.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chipClass(kind === k)}>
              {t(`recurring.kind.${k}`)}
            </button>
          ))}
        </div>
      </fieldset>

      {kind === 'weekly' && (
        <fieldset>
          <div className="mb-1 flex items-center justify-between gap-2">
            <legend className="text-sm font-bold text-ink">{t('recurring.weekdaysLegend')}</legend>
            <button
              type="button"
              onClick={() => setWeekdays(ALL_WEEKDAYS)}
              className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-bold text-primary-ink underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              {t('recurring.selectEveryDay')}
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {weekdayOptions.map((day) => {
              const checked = weekdays.includes(day.value)
              return (
                <button
                  key={day.value}
                  type="button"
                  aria-pressed={checked}
                  aria-label={day.long}
                  onClick={() => toggleWeekday(day.value)}
                  className={`${chipClass(checked)} px-0`}
                >
                  {day.short}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      {kind === 'monthDay' && (
        <div>
          <label htmlFor={monthDayId} className={labelClass}>
            {t('recurring.monthDayLabel')}
          </label>
          <select
            id={monthDayId}
            value={monthDay}
            onChange={(e) => setMonthDay(Number(e.target.value))}
            aria-describedby={`${monthDayId}-hint`}
            className={`${inputClass} w-auto min-w-24 cursor-pointer`}
          >
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <p id={`${monthDayId}-hint`} className="mt-1 text-xs text-ink-muted">
            {t('recurring.monthDayHint')}
          </p>
        </div>
      )}

      {kind === 'monthWeekday' && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={monthWeekId} className={labelClass}>
              {t('recurring.monthWeekLabel')}
            </label>
            <select
              id={monthWeekId}
              value={monthWeek}
              onChange={(e) => setMonthWeek(Number(e.target.value))}
              className={`${inputClass} cursor-pointer`}
            >
              {[1, 2, 3, 4, LAST_WEEK].map((w) => (
                <option key={w} value={w}>
                  {t(`recurring.ordinal.w${w}` as 'recurring.ordinal.w1')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={monthWeekdayId} className={labelClass}>
              {t('recurring.monthWeekdayLabel')}
            </label>
            <select
              id={monthWeekdayId}
              value={monthWeekday}
              onChange={(e) => setMonthWeekday(Number(e.target.value))}
              className={`${inputClass} cursor-pointer`}
            >
              {ALL_WEEKDAYS.map((d) => (
                <option key={d} value={d}>
                  {t(`recurring.weekdayName.d${d}` as 'recurring.weekdayName.d1')}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label htmlFor={startId} className={labelClass}>
              {t('recurring.startDateLabel')}
            </label>
            <input
              id={startId}
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value || today)}
              className={inputClass}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor={endId} className={labelClass}>
              {t('recurring.endDateLabel')}
            </label>
            <input
              id={endId}
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-invalid={!endValid}
              aria-describedby={endHintId}
              className={inputClass}
            />
          </div>
        </div>
        <p id={endHintId} className="mt-1 text-xs text-ink-muted">
          {t('recurring.endDateHint')}
        </p>
      </div>

      <fieldset>
        <legend className={labelClass}>{t('recurring.priorityLegend')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {(['normal', 'important', 'urgent'] as const).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={priority === p}
              onClick={() => setPriority(p)}
              className={chipClass(priority === p)}
            >
              {p === 'normal' ? t('recurring.priorityNormal') : taskTags[p].label}
            </button>
          ))}
        </div>
      </fieldset>

      {initial && (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold text-ink">
          <input
            type="checkbox"
            role="switch"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="size-4 cursor-pointer accent-primary"
          />
          {t('recurring.activeLabel')}
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-[var(--danger-bg)] px-3 py-2 text-sm font-bold text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={!canSubmit}
          className="sketch flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 bg-primary px-4 text-sm font-bold text-white hover:brightness-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45"
        >
          {pending ? (
            <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            !initial && <Plus size={15} aria-hidden="true" />
          )}
          {initial ? t('recurring.saveChanges') : t('recurring.submit')}
        </button>
        {onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={pending}
            className="min-h-11 cursor-pointer rounded-lg px-4 text-sm font-bold text-ink-muted hover:bg-accent-tint focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            {t('recurring.cancelEdit')}
          </button>
        )}
      </div>
    </form>
  )
}
