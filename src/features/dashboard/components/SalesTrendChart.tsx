import { useState } from 'react'
import { formatPrice } from '@/lib/utils'
import { jakartaShortDate } from '@/features/dashboard/lib/date'
import { useElementWidth } from '@/features/dashboard/hooks/useElementWidth'
import type { SalesTrendPoint } from '@/features/dashboard/types/dashboard'

interface SalesTrendChartProps {
  data: SalesTrendPoint[] | undefined
  isLoading: boolean
  isError: boolean
}

const HEIGHT = 256
const PAD = { top: 16, right: 12, bottom: 48, left: 56 }

const formatAxis = (value: number): string => {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt`
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })}rb`
  }
  return String(Math.round(value))
}

export const SalesTrendChart = ({ data, isLoading, isError }: SalesTrendChartProps) => {
  const { ref, width } = useElementWidth()
  const [hover, setHover] = useState<{ x: number; y: number; label: string; date: string; total: number } | null>(null)

  const points = data ?? []
  const hasData = points.some((point) => point.total > 0)

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="flex h-full items-end gap-3 px-2">
          {Array.from({ length: 7 }).map((_, index) => (
            <div
              key={index}
              className="flex-1 animate-pulse rounded-t-[6px] bg-muted"
              style={{ height: `${30 + (index % 4) * 15}%` }}
            />
          ))}
        </div>
      )
    }

    if (isError) {
      return (
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">Gagal memuat data penjualan</p>
        </div>
      )
    }

    if (!hasData) {
      return (
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">Belum ada transaksi</p>
        </div>
      )
    }

    const chartWidth = width || 600
    const max = Math.max(...points.map((point) => point.total), 1)
    const plotWidth = Math.max(chartWidth - PAD.left - PAD.right, 10)
    const plotHeight = HEIGHT - PAD.top - PAD.bottom
    const slot = plotWidth / points.length
    const barWidth = Math.min(slot * 0.55, 44)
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
            const barHeight = (point.total / max) * plotHeight
            const barX = slotX + (slot - barWidth) / 2
            const barY = baseline - barHeight

            return (
              <g key={point.date}>
                <rect
                  x={barX}
                  y={barHeight > 0 ? barY : baseline}
                  width={barWidth}
                  height={Math.max(barHeight, point.total > 0 ? 2 : 0)}
                  rx={6}
                  fill="var(--accent)"
                />
                <rect
                  x={slotX}
                  y={PAD.top}
                  width={slot}
                  height={plotHeight}
                  fill="transparent"
                  onMouseEnter={() =>
                    setHover({
                      x: slotX + slot / 2,
                      y: barHeight > 0 ? barY : baseline,
                      label: point.label,
                      date: point.date,
                      total: point.total,
                    })
                  }
                  onMouseLeave={() => setHover(null)}
                />
                <text
                  x={slotX + slot / 2}
                  y={baseline + 18}
                  textAnchor="middle"
                  fontSize={11}
                  fill="var(--muted-foreground)"
                >
                  {point.label}
                </text>
                <text
                  x={slotX + slot / 2}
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
            <p className="text-accent">{formatPrice(hover.total)}</p>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="rounded-[16px] border border-border bg-[var(--card)] p-6 shadow-sm">
      <h3 className="text-sm font-medium">Sales Trend</h3>
      <div ref={ref} className="relative mt-4 w-full overflow-hidden" style={{ height: HEIGHT }}>
        {renderBody()}
      </div>
    </div>
  )
}
