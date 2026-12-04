import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatPrice } from '@/lib/utils'
import type { DashboardAnalytics } from '@/features/dashboard/types/dashboard'

interface AdditionalAnalyticsProps {
  analytics: DashboardAnalytics | undefined
  periodLabel: string
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

const PAYMENT_ORDER = ['Cash', 'QRIS', 'Transfer', 'Debit Card', 'Credit Card'] as const

export const AdditionalAnalytics = ({
  analytics,
  periodLabel,
  isLoading,
  isError,
  onRetry,
}: AdditionalAnalyticsProps) => {
  const bestSelling = analytics?.bestSelling ?? []
  const hasTransactions = (analytics?.totalTransactions ?? 0) > 0
  const paymentMap = new Map(
    (analytics?.paymentMethods ?? []).map((payment) => [payment.method, payment])
  )

  const stats = [
    { label: 'Total Revenue', value: formatPrice(analytics?.totalRevenue ?? 0) },
    { label: 'Total Discount', value: formatPrice(analytics?.totalDiscount ?? 0) },
    { label: 'Total Transactions', value: String(analytics?.totalTransactions ?? 0) },
    { label: 'Avg Transaction', value: formatPrice(analytics?.averageTransactionValue ?? 0) },
  ]

  return (
    <div className="rounded-[16px] border border-border bg-[var(--card)] p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Sales Analytics – {periodLabel}</h3>
        {isError && !isLoading && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw size={14} className="mr-2" />
            Coba Lagi
          </Button>
        )}
      </div>

      {isError && !isLoading ? (
        <div className="mt-6 py-8 text-center">
          <p className="text-sm text-muted-foreground">Gagal memuat analitik penjualan</p>
        </div>
      ) : (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-[12px] border border-border p-3">
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                {isLoading ? (
                  <div className="mt-2 h-5 w-20 animate-pulse rounded-[6px] bg-muted" />
                ) : (
                  <p className="mt-1 truncate text-lg font-semibold">{stat.value}</p>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h4 className="text-sm font-medium">Best Selling Products</h4>
              {isLoading ? (
                <div className="mt-3 space-y-2">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="h-10 animate-pulse rounded-[10px] bg-muted" />
                  ))}
                </div>
              ) : bestSelling.length === 0 ? (
                <p className="mt-3 py-6 text-center text-sm text-muted-foreground">
                  Belum ada penjualan pada periode ini.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {bestSelling.map((item, index) => (
                    <li
                      key={item.variantId}
                      className="flex items-center gap-3 rounded-[10px] border border-border p-2.5"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.productName}</p>
                        <p className="truncate text-xs text-muted-foreground">{item.sku}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">{item.qty} pcs</p>
                        <p className="text-xs text-muted-foreground">{formatPrice(item.revenue)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h4 className="text-sm font-medium">Payment Methods</h4>
              {isLoading ? (
                <div className="mt-3 space-y-2">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="h-10 animate-pulse rounded-[10px] bg-muted" />
                  ))}
                </div>
              ) : !hasTransactions ? (
                <p className="mt-3 py-6 text-center text-sm text-muted-foreground">
                  Belum ada pembayaran pada periode ini.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {PAYMENT_ORDER.map((method) => {
                    const payment = paymentMap.get(method)
                    return (
                      <li
                        key={method}
                        className="flex items-center justify-between rounded-[10px] border border-border p-2.5"
                      >
                        <div>
                          <p className="text-sm font-medium">{method}</p>
                          <p className="text-xs text-muted-foreground">
                            {payment?.count ?? 0} transaksi
                          </p>
                        </div>
                        <p className="text-sm font-semibold">{formatPrice(payment?.amount ?? 0)}</p>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
