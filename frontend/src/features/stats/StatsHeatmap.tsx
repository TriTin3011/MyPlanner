import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { StatsHeatmapDayDto } from '../../api/types'
import { INTL_LOCALE } from '../../i18n/languages'
import { useSettings } from '../../store/settings'
import { buildHeatmapGrid, formatDm, weekdayLabel } from './statsFormat'
import { SimpleTable, StatsCard } from './StatsCard'

// Màu 5 mức (level do BE tính): 0 là nền nhạt, 1–4 đậm dần theo màu chính của theme.
const LEVEL_BG = [
  'var(--accent-tint)',
  'color-mix(in srgb, var(--primary) 30%, var(--surface))',
  'color-mix(in srgb, var(--primary) 55%, var(--surface))',
  'color-mix(in srgb, var(--primary) 80%, var(--surface))',
  'var(--primary)',
]

// Chỉ ghi nhãn T2, T4, T6, CN để đỡ rối (SPEC §11.4).
const LABELED_ROWS = new Set([0, 2, 4, 6])
// Ô to nhất (px) trên màn rộng; lưới không giãn quá cỡ này để ô không thành khối lớn khi khoảng ngắn.
const MAX_CELL = 40
const MIN_CELL = 14
const GAP = 4

export function StatsHeatmap({ days, today }: { days: StatsHeatmapDayDto[]; today: string }) {
  const { t } = useTranslation()
  const language = useSettings((s) => s.language)
  const locale = INTL_LOCALE[language]
  const grid = useMemo(() => buildHeatmapGrid(days, locale), [days, locale])

  // Lưới CSS: cột 1 là nhãn thứ, các cột sau mỗi cột một tuần. Ô dùng aspect-square nên chiều cao
  // luôn bằng chiều rộng cột, ô vuông ở mọi bề rộng màn hình (SVG cố định cỡ không làm được điều này).
  const gridStyle = {
    gridTemplateColumns: `auto repeat(${grid.columns}, minmax(${MIN_CELL}px, 1fr))`,
    gap: GAP,
    maxWidth: `calc(2rem + ${grid.columns} * ${MAX_CELL + GAP}px)`,
  }

  return (
    <StatsCard
      id="stats-heatmap"
      title={t('stats.heatmap.title')}
      chart={
        <div className="overflow-x-auto pb-1">
          <div role="img" aria-label={t('stats.heatmap.svgAria')} className="grid" style={gridStyle}>
            {grid.monthLabels.map((m) => (
              <span
                key={`${m.col}-${m.label}`}
                className="text-[11px] whitespace-nowrap text-ink-muted"
                style={{ gridColumn: m.col + 2, gridRow: 1 }}
              >
                {m.label}
              </span>
            ))}
            {Array.from({ length: 7 }, (_, row) => (
              <span
                key={row}
                className="flex items-center pr-1 text-[11px] text-ink-muted"
                style={{ gridColumn: 1, gridRow: row + 2 }}
              >
                {LABELED_ROWS.has(row) ? weekdayLabel(row + 1, true, locale) : ''}
              </span>
            ))}
            {grid.blanks.map((b) => (
              <span
                key={`blank-${b.row}-${b.col}`}
                className="aspect-square rounded-md border border-[var(--line)] bg-surface"
                style={{ gridColumn: b.col + 2, gridRow: b.row + 2 }}
              />
            ))}
            {grid.cells.map((c) => (
              <span
                key={c.date}
                title={t('stats.heatmap.cellTitle', { date: formatDm(c.date), count: c.done })}
                className="aspect-square rounded-md"
                style={{
                  gridColumn: c.col + 2,
                  gridRow: c.row + 2,
                  background: LEVEL_BG[Math.max(0, Math.min(4, c.level))],
                  boxShadow: c.date === today ? 'inset 0 0 0 2px var(--ink)' : undefined,
                }}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-end gap-1 text-xs text-ink-muted" aria-hidden="true">
            {t('stats.heatmap.less')}
            {LEVEL_BG.map((bg) => (
              <span key={bg} className="inline-block size-3.5 rounded-[3px]" style={{ background: bg }} />
            ))}
            {t('stats.heatmap.more')}
          </div>
        </div>
      }
      table={
        <SimpleTable
          head={[t('stats.heatmap.colDate'), t('stats.heatmap.colDone')]}
          rows={days
            .filter((d) => d.done > 0)
            .map((d) => [`${weekdayLabel(((new Date(`${d.date}T00:00:00`).getDay() + 6) % 7) + 1, true, locale)} ${formatDm(d.date)}`, d.done])}
        />
      }
    />
  )
}