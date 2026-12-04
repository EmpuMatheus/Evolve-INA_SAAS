import { useQuery } from '@tanstack/react-query'
import { dashboardService } from '@/features/dashboard/services/dashboard.service'

export const useDashboardSummary = () => {
  return useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: dashboardService.getSummary,
  })
}

export const useSalesTrend = () => {
  return useQuery({
    queryKey: ['dashboard', 'sales-trend'],
    queryFn: dashboardService.getSalesTrend,
  })
}

export const useStockMovement = () => {
  return useQuery({
    queryKey: ['dashboard', 'stock-movement'],
    queryFn: dashboardService.getStockMovement,
  })
}

export const useLowStock = () => {
  return useQuery({
    queryKey: ['dashboard', 'low-stock'],
    queryFn: dashboardService.getLowStock,
  })
}

export const useDashboard = () => {
  const summary = useDashboardSummary()
  const salesTrend = useSalesTrend()
  const stockMovement = useStockMovement()
  const lowStock = useLowStock()

  const isError =
    summary.isError || salesTrend.isError || stockMovement.isError || lowStock.isError

  const refetchAll = () =>
    Promise.all([
      summary.refetch(),
      salesTrend.refetch(),
      stockMovement.refetch(),
      lowStock.refetch(),
    ])

  return { summary, salesTrend, stockMovement, lowStock, isError, refetchAll }
}
