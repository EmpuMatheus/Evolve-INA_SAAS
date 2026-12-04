import { useState } from 'react'
import { jakartaShortDate } from '@/features/dashboard/lib/date'
import { useElementWidth } from '@/features/dashboard/hooks/useElementWidth'
import type { StockMovementPoint } from '@/features/dashboard/types/dashboard'

interface StockMovementChartProps {
  data: StockMovementPoint[] | undefined
  isLoading: boolean
  isError: boolean
}

const HEIGHT = 256
const PAD = { top: 16, right: 12, bottom: 48, left: 44 }

const formatAxis = (value: number): string => {
  if (value >= 1_000) return `${(value / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}rb`
  return String(Math.round(value))
}

export const StockMovementChart = ({ data, isLoading, isError }: StockMovementChartProps) => {
  const { ref, width } = useElementWidth()
  const [hover, setHover] = useState<{ x: number; y: number; label: string; date: string; stockIn: number; stockOut: number } | null>(null)

  const points = data ?? []
  const hasData = points.some((point) => point.stockIn > 0 || point.stockOut > 0)

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="flex h-full items-end gap-4 px-2">
          {Array.from({ length: 7 }).map((_, index) => (
            <div key={index} className="flex flex-1 items-end gap-1">
              <div className="flex-1 animate-pulse rounded-t-[6px] bg-muted" style={{ height: `${35 + (index % 3) * 15}%` }} />
              <div className="flex-1 animate-pulse rounded-t-[6px] bg-muted" style={{ height: `${20 + (index % 4) * 10}%` }} />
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
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">Belum ada pergerakan stok</p>
        </div>
      )
    }

    const chartWidth = width || 600
    const max = Math.max(...points.flatMap((point) => [point.stockIn, point.stockOut]), 1)
    const plotWidth = Math.max(chartWidth - PAD.left - PAD.right, 10)
    const plotHeight = HEIGHT - PAD.top - PAD.bottom
    const slot = plotWidth / points.length
    const barWidth = Math.min(slot * 0.28, 22)
    const baseline = PAD.top + plotHeight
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
            const inHeight = (point.stockIn / max) * plotHeight
            const outHeight = (point.stockOut / max) * plotHeight
            const topY = baseline - Math.max(inHeight, outHeight)

            return (
              <g key={point.date}>
                <rect
                  x={center - barWidth - 1}
                  y={baseline - inHeight}
                  width={barWidth}
                  height={Math.max(inHeight, point.stockIn > 0 ? 2 : 0)}
                  rx={4}
                  fill="var(--color-success)"
                />
                <rect
                  x={center + 1}
                  y={baseline - outHeight}
                  width={barWidth}
                  height={Math.max(outHeight, point.stockOut > 0 ? 2 : 0)}
                  rx={4}
                  fill="var(--color-danger)"
                />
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
                      label: point.label,
                      date: point.date,
                      stockIn: point.stockIn,
                      stockOut: point.stockOut,
                    })
                  }
                  onMouseLeave={() => setHover(null)}
                />
                <text
                  x={center}
                  y={baseline + 18}
                  textAnchor="middle"
                  fontSize={11}
                  fill="var(--muted-foreground)"
                >
                  {point.label}
                </text>
                <text
                  x={center}
                  y={baseline + 34}
                  textAnchor="middle"
                  fontSize={10}
                  fill="var(--muted-foreground)"
                >
                  {jakartaShortDate(point.date)}
                </text>
              </g>
            )
          })}
        </svg>

        {hover && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-[10px] border border-border bg-[var(--card)] px-3 py-2 text-xs shadow-lg"
            style={{ left: hover.x, top: Math.max(hover.y - 8, 0) }}
          >
            <p className="font-medium">{`${hover.label}, ${jakartaShortDate(hover.date)}`}</p>
            <p className="text-success">In: {hover.stockIn}</p>
            <p className="text-danger">Out: {hover.stockOut}</p>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="rounded-[16px] border border-border bg-[var(--card)] p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Stock Movement</h3>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--color-success)' }} />
            Stock In
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--color-danger)' }} />
            Stock Out
          </span>
        </div>
      </div>
      <div ref={ref} className="relative mt-4 w-full overflow-hidden" style={{ height: HEIGHT }}>
        {renderBody()}
      </div>
    </div>
  )
}
