import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDashboard } from '@/features/dashboard/hooks/useDashboard'
import { DashboardPeriodFilter } from '@/features/dashboard/components/DashboardPeriodFilter'
import { DashboardSummaryCards } from '@/features/dashboard/components/DashboardSummaryCards'
import { SalesTrendChart } from '@/features/dashboard/components/SalesTrendChart'
import { StockMovementChart } from '@/features/dashboard/components/StockMovementChart'
import { AdditionalAnalytics } from '@/features/dashboard/components/AdditionalAnalytics'
import { LowStockProducts } from '@/features/dashboard/components/LowStockProducts'
import { jakartaMonthLabel, jakartaNowPeriod } from '@/features/dashboard/lib/date'
import type { DashboardPeriod } from '@/features/dashboard/types/dashboard'

export const DashboardPage = () => {
  const [period, setPeriod] = useState<DashboardPeriod>(() => jakartaNowPeriod())
  const { realtimeSummary, analytics, lowStock, isError, refetchAll } = useDashboard(period)

  const periodLabel = jakartaMonthLabel(period.year, period.month)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of your store</p>
        </div>
        <DashboardPeriodFilter
          month={period.month}
          year={period.year}
          onMonthChange={(month) => setPeriod((prev) => ({ ...prev, month }))}
          onYearChange={(year) => setPeriod((prev) => ({ ...prev, year }))}
          onReset={() => setPeriod(jakartaNowPeriod())}
        />
      </div>

      {isError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-danger/40 bg-danger/5 px-4 py-2 text-sm">
          <span className="text-muted-foreground">Sebagian data dashboard gagal dimuat.</span>
          <Button variant="outline" size="sm" onClick={() => refetchAll()}>
            <RotateCcw size={14} className="mr-2" />
            Coba Lagi
          </Button>
        </div>
      )}

      <DashboardSummaryCards
        summary={realtimeSummary.data}
        analytics={analytics.data}
        summaryLoading={realtimeSummary.isLoading}
        analyticsLoading={analytics.isLoading}
        summaryError={realtimeSummary.isError}
        analyticsError={analytics.isError}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <SalesTrendChart
          data={analytics.data?.trend}
          periodLabel={periodLabel}
          isLoading={analytics.isLoading}
          isError={analytics.isError}
        />
        <StockMovementChart
          data={analytics.data?.stockMovement}
          periodLabel={periodLabel}
          isLoading={analytics.isLoading}
          isError={analytics.isError}
        />
      </div>

      <AdditionalAnalytics
        analytics={analytics.data}
        periodLabel={periodLabel}
        isLoading={analytics.isLoading}
        isError={analytics.isError}
        onRetry={() => analytics.refetch()}
      />

      <LowStockProducts
        data={lowStock.data}
        isLoading={lowStock.isLoading}
        isError={lowStock.isError}
        onRetry={() => lowStock.refetch()}
      />
    </div>
  )
}
