import { RotateCcw, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDashboard } from '@/features/dashboard/hooks/useDashboard'
import { DashboardSummaryCards } from '@/features/dashboard/components/DashboardSummaryCards'
import { SalesTrendChart } from '@/features/dashboard/components/SalesTrendChart'
import { StockMovementChart } from '@/features/dashboard/components/StockMovementChart'
import { LowStockProducts } from '@/features/dashboard/components/LowStockProducts'

export const DashboardPage = () => {
  const { summary, salesTrend, stockMovement, lowStock, refetchAll } = useDashboard()

  if (summary.isError) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of your store</p>
        </div>
        <div className="flex flex-col items-center justify-center gap-4 rounded-[16px] border border-border bg-[var(--card)] py-20">
          <ShieldAlert size={48} className="text-danger" />
          <p className="text-sm text-muted-foreground">Gagal memuat data dashboard.</p>
          <Button variant="outline" onClick={() => refetchAll()}>
            <RotateCcw size={16} className="mr-2" />Coba Lagi
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of your store</p>
      </div>

      <DashboardSummaryCards summary={summary.data} isLoading={summary.isLoading} />

      <div className="grid gap-6 lg:grid-cols-2">
        <SalesTrendChart
          data={salesTrend.data}
          isLoading={salesTrend.isLoading}
          isError={salesTrend.isError}
        />
        <StockMovementChart
          data={stockMovement.data}
          isLoading={stockMovement.isLoading}
          isError={stockMovement.isError}
        />
      </div>

      <LowStockProducts
        data={lowStock.data}
        isLoading={lowStock.isLoading}
        isError={lowStock.isError}
        onRetry={() => lowStock.refetch()}
      />
    </div>
  )
}
