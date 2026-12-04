import { useState } from 'react'
import { jakartaShortDate } from '@/features/dashboard/lib/date'
import { useElementWidth } from '@/features/dashboard/hooks/useElementWidth'
import type { StockMovementPoint } from '@/features/dashboard/types/dashboard'

interface StockMovementChartProps {
  data: StockMovementPoint[] | undefined
  periodLabel: string
  isLoading: boolean
  isError: boolean
}

const HEIGHT = 256
const PAD = { top: 16, right: 12, bottom: 40, left: 44 }

const formatAxis = (value: number): string => {
  if (value >= 1_000) return `${(value / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}rb`
  return String(Math.round(value))
}

export const StockMovementChart = ({ data, periodLabel, isLoading, isError }: StockMovementChartProps) => {
  const { ref, width } = useElementWidth()
  const [hover, setHover] = useState<{
    x: number
    y: number
    date: string
    stockIn: number
    stockOut: number
    adjustment: number
  } | null>(null)

  const points = data ?? []
  const hasData = points.some(
    (point) => point.stockIn > 0 || point.stockOut > 0 || point.adjustment > 0
  )

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="flex h-full items-end gap-4 px-2">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="flex flex-1 items-end gap-1">
              <div className="flex-1 animate-pulse rounded-t-[6px] bg-muted" style={{ height: `${25 + (index % 3) * 12}%` }} />
              <div className="flex-1 animate-pulse rounded-t-[6px] bg-muted" style={{ height: `${15 + (index % 4) * 8}%` }} />
              <div className="flex-1 animate-pulse rounded-t-[6px] bg-muted" style={{ height: `${10 + (index % 2) * 6}%` }} />
            </div>
          ))}
        </div>
      )
    }

    if (isError) {
      return (
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">Gagal memuat data pergerakan stok</p>
        </div>
      )
    }

    if (!hasData) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-1">
          <p className="text-sm text-muted-foreground">Belum ada pergerakan stok</p>
          <p className="text-xs text-muted-foreground">{periodLabel}</p>
        </div>
      )
    }

    const chartWidth = width || 600
    const max = Math.max(
      ...points.flatMap((point) => [point.stockIn, point.stockOut, point.adjustment]),
      1
    )
    const plotWidth = Math.max(chartWidth - PAD.left - PAD.right, 10)
    const plotHeight = HEIGHT - PAD.top - PAD.bottom
    const slot = plotWidth / points.length
    const gap = 1
    const barWidth = Math.min((slot - gap * 2) / 3, 14)
    const baseline = PAD.top + plotHeight
    const labelStep = Math.max(1, Math.ceil(points.length / 12))
    const gridlines = [0, 0.25, 0.5, 0.75, 1]

    return (
      <>
        <svg width={chartWidth} height={HEIGHT} className="block max-w-full">
          {gridlines.map((ratio) => {
            const y = PAD.top + plotHeight * (1 - ratio)
            return (
              <g key={ratio}>
                <line
                  x1={PAD.left}
                  x2={chartWidth - PAD.right}
                  y1={y}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
                <text
                  x={PAD.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize={10}
                  fill="var(--muted-foreground)"
                >
                  {formatAxis(max * ratio)}
                </text>
              </g>
            )
          })}

          {points.map((point, index) => {
            const slotX = PAD.left + slot * index
            const center = slotX + slot / 2
            const groupWidth = barWidth * 3 + gap * 2
            const startX = center - groupWidth / 2

            const inHeight = (point.stockIn / max) * plotHeight
            const outHeight = (point.stockOut / max) * plotHeight
            const adjHeight = (point.adjustment / max) * plotHeight
            const topY = baseline - Math.max(inHeight, outHeight, adjHeight)

            const bars = [
              { x: startX, height: inHeight, value: point.stockIn, fill: 'var(--color-success)' },
              {
                x: startX + barWidth + gap,
                height: outHeight,
                value: point.stockOut,
                fill: 'var(--color-danger)',
              },
              {
                x: startX + (barWidth + gap) * 2,
                height: adjHeight,
                value: point.adjustment,
                fill: 'var(--color-warning)',
              },
            ]

            return (
              <g key={point.date}>
                {bars.map((bar) => (
                  <rect
                    key={bar.fill}
                    x={bar.x}
                    y={baseline - bar.height}
                    width={barWidth}
                    height={Math.max(bar.height, bar.value > 0 ? 2 : 0)}
                    rx={3}
                    fill={bar.fill}
                  />
                ))}
                <rect
                  x={slotX}
                  y={PAD.top}
                  width={slot}
                  height={plotHeight}
                  fill="transparent"
                  onMouseEnter={() =>
                    setHover({
                      x: center,
                      y: topY,
                      date: point.date,
                      stockIn: point.stockIn,
                      stockOut: point.stockOut,
                      adjustment: point.adjustment,
                    })
                  }
                  onMouseLeave={() => setHover(null)}
                />
                {(index % labelStep === 0 || index === points.length - 1) && (
                  <text
                    x={center}
                    y={baseline + 18}
                    textAnchor="middle"
                    fontSize={10}
                    fill="var(--muted-foreground)"
                  >
                    {point.label}
                  </text>
                )}
              </g>
            )
          })}
        </svg>

        {hover && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-[10px] border border-border bg-[var(--card)] px-3 py-2 text-xs shadow-lg"
            style={{ left: hover.x, top: Math.max(hover.y - 8, 0) }}
          >
            <p className="font-medium">{jakartaShortDate(hover.date)}</p>
            <p className="text-success">In: {hover.stockIn}</p>
            <p className="text-danger">Out: {hover.stockOut}</p>
            <p className="text-warning">Adjustment: {hover.adjustment}</p>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="rounded-[16px] border border-border bg-[var(--card)] p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Stock Movement – {periodLabel}</h3>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--color-success)' }} />
            Stock In
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--color-danger)' }} />
            Stock Out
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--color-warning)' }} />
            Adjustment
          </span>
        </div>
      </div>
      <div ref={ref} className="relative mt-4 w-full overflow-hidden" style={{ height: HEIGHT }}>
        {renderBody()}
      </div>
    </div>
  )
}
