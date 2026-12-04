import type {
  DashboardAnalytics,
  DashboardRealtimeSummary,
} from '@/features/dashboard/types/dashboard'
import { formatPrice } from '@/lib/utils'

interface DashboardSummaryCardsProps {
  summary: DashboardRealtimeSummary | undefined
  analytics: DashboardAnalytics | undefined
  summaryLoading: boolean
  analyticsLoading: boolean
  summaryError: boolean
  analyticsError: boolean
}

export const DashboardSummaryCards = ({
  summary,
  analytics,
  summaryLoading,
  analyticsLoading,
  summaryError,
  analyticsError,
}: DashboardSummaryCardsProps) => {
  const cards = [
    {
      label: 'Total Products',
      value: String(summary?.totalProducts ?? 0),
      isLoading: summaryLoading,
      isError: summaryError,
    },
    {
      label: 'Total Stock',
      value: String(summary?.totalStock ?? 0),
      isLoading: summaryLoading,
      isError: summaryError,
    },
    {
      label: 'Inventory Value',
      value: formatPrice(summary?.inventoryValue ?? 0),
      isLoading: summaryLoading,
      isError: summaryError,
    },
    {
      label: 'Sales This Month',
      value: formatPrice(analytics?.totalRevenue ?? 0),
      isLoading: analyticsLoading,
      isError: analyticsError,
    },
    {
      label: 'Transactions This Month',
      value: String(analytics?.totalTransactions ?? 0),
      isLoading: analyticsLoading,
      isError: analyticsError,
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-[16px] border border-border bg-[var(--card)] p-4 shadow-sm"
        >
          <p className="text-sm text-muted-foreground">{card.label}</p>
          {card.isLoading ? (
            <div className="mt-2 h-7 w-24 animate-pulse rounded-[8px] bg-muted" />
          ) : (
            <p className={`mt-1 truncate text-2xl font-semibold ${card.isError ? 'text-muted-foreground' : ''}`}>
              {card.isError ? '—' : card.value}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}
