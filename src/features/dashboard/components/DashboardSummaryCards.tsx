import type { DashboardSummary } from '@/features/dashboard/types/dashboard'
import { formatPrice } from '@/lib/utils'

interface DashboardSummaryCardsProps {
  summary: DashboardSummary | undefined
  isLoading: boolean
}

export const DashboardSummaryCards = ({ summary, isLoading }: DashboardSummaryCardsProps) => {
  const cards = [
    { label: 'Total Products', value: String(summary?.totalProducts ?? 0) },
    { label: 'Total Stock', value: String(summary?.totalStock ?? 0) },
    { label: 'Inventory Value', value: formatPrice(summary?.inventoryValue ?? 0) },
    { label: "Today's Sales", value: formatPrice(summary?.todaySales ?? 0) },
    { label: 'Monthly Sales', value: formatPrice(summary?.monthlySales ?? 0) },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-[16px] border border-border bg-[var(--card)] p-4 shadow-sm"
        >
          <p className="text-sm text-muted-foreground">{card.label}</p>
          {isLoading ? (
            <div className="mt-2 h-7 w-24 animate-pulse rounded-[8px] bg-muted" />
          ) : (
            <p className="mt-1 truncate text-2xl font-semibold">{card.value}</p>
          )}
        </div>
      ))}
    </div>
  )
}
