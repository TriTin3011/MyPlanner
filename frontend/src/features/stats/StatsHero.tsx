import { CircleCheckBig, Check, Flame } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { StatsDto } from '../../api/types'
import { weekdayLabel } from './statsFormat'

// Mức thay đổi so với kỳ trước (BE tính): tam giác ▲ xanh khi tăng, ▼ đỏ khi giảm, như bản mẫu.
function Delta({ value, unit }: { value: number | null | undefined; unit: string }) {
  if (value === null || value === undefined) return <span className="text-ink-muted">–</span>
  const up = value >= 0
  return (
    <span className={`inline-flex items-center gap-1 font-extrabold ${up ? 'text-primary' : 'text-danger'}`}>
      <span aria-hidden="true" className="text-[0.75em]">
        {up ? '▲' : '▼'}
      </span>
      {up ? '+' : ''}
      {value}
      {unit}
    </span>
  )
}

// Đường xu hướng nhỏ theo tuần: chỉ một nét, chấm ở tuần cuối (bản mẫu không tô nền).
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null
  const w = 160
  const h = 44
  const xy = values.map((v, i) => [(i / (values.length - 1)) * (w - 6), h - 6 - (v / 100) * (h - 12)] as const)
  const [lx, ly] = xy[xy.length - 1]
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="hidden h-11 w-36 shrink-0 sm:block lg:w-40" aria-hidden="true">
      <polyline
        points={xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={lx} cy={ly} r="3.5" fill="var(--primary)" />
    </svg>
  )
}

// Một thẻ số liệu: icon bên trái, nhãn chữ hoa nhỏ, số lớn, dòng phụ bên dưới.
function KpiCard({ icon, label, value, sub }: { icon: ReactNode; label: string; value: ReactNode; sub: ReactNode }) {
  return (
    <div className="sketch flex gap-3 p-3.5 lg:p-4">
      <span className="mt-0.5 shrink-0 text-primary">{icon}</span>
      <dl className="min-w-0">
        <dt className="text-xs font-extrabold tracking-wide text-ink-muted uppercase">{label}</dt>
        <dd className="mt-1 font-display text-2xl leading-tight font-extrabold text-primary lg:text-3xl">{value}</dd>
        <dd className="mt-1 text-sm text-ink-muted">{sub}</dd>
      </dl>
    </div>
  )
}

// Đầu trang Thống kê (SPEC §11.1): thẻ lớn tỉ lệ hoàn thành + 3 thẻ KPI. Mọi số do BE tính.
export function StatsHero({ data, rangeLabel }: { data: StatsDto; rangeLabel: string }) {
  const { t } = useTranslation()
  const { hero, kpis } = data
  const pointsUnit = t('stats.hero.pointsUnit')
  return (
    <div className="space-y-3 lg:space-y-4">
      <section
        data-tour="stats-hero"
        aria-label={t('stats.hero.title')}
        className="sketch flex items-center justify-between gap-4 p-4 lg:p-5"
      >
        <div className="min-w-0">
          <p className="text-xs font-extrabold tracking-wide text-ink-muted uppercase">
            {t('stats.hero.titleRange', { range: rangeLabel })}
          </p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-5xl leading-none font-extrabold text-primary lg:text-6xl">
              {hero.completionPercent}%
            </span>
            <span className="text-sm">
              <Delta value={hero.deltaPoints} unit={pointsUnit} />{' '}
              <span className="font-semibold text-ink-muted">{t('stats.hero.compared', { range: rangeLabel })}</span>
            </span>
          </p>
          <p className="mt-3 text-sm text-ink-muted">
            <b className="font-extrabold text-ink">{hero.tasksDone}</b>/{hero.tasksTotal}{' '}
            {t('stats.hero.taskWord', { count: hero.tasksTotal })}
            {hero.bestWeekday && (
              <>
                {' · '}
                {t('stats.hero.bestWeekday')}{' '}
                <b className="font-extrabold text-ink">{weekdayLabel(hero.bestWeekday)}</b>
              </>
            )}
          </p>
        </div>
        <Sparkline values={hero.weeklySparkline.map((p) => p.percent)} />
      </section>

      <div className="grid gap-3 sm:grid-cols-3 lg:gap-4">
        <KpiCard
          icon={<Check size={20} strokeWidth={2.5} aria-hidden="true" />}
          label={t('stats.hero.kpiTasksDone')}
          value={kpis.tasksDone}
          sub={<Delta value={kpis.tasksDonePercentChange} unit="%" />}
        />
        <KpiCard
          icon={<Flame size={20} aria-hidden="true" />}
          label={t('stats.hero.kpiActivityStreak')}
          value={
            <>
              {kpis.activityCurrentStreak}{' '}
              <span className="text-base">{t('stats.hero.dayUnit', { count: kpis.activityCurrentStreak })}</span>
            </>
          }
          sub={t('stats.hero.longestStreak', { count: kpis.activityLongestStreak })}
        />
        <KpiCard
          icon={<CircleCheckBig size={20} aria-hidden="true" />}
          label={t('stats.hero.kpiHabits')}
          value={`${kpis.habitPercent}%`}
          sub={<Delta value={kpis.habitDeltaPoints} unit={pointsUnit} />}
        />
      </div>
    </div>
  )
}
