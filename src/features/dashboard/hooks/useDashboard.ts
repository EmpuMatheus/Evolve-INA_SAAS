import { useQuery } from '@tanstack/react-query'
import { dashboardService } from '@/features/dashboard/services/dashboard.service'
import type { DashboardPeriod } from '@/features/dashboard/types/dashboard'

export const useRealtimeSummary = () => {
  return useQuery({
    queryKey: ['dashboard', 'realtime'],
    queryFn: dashboardService.getRealtimeSummary,
  })
}

export const usePeriodAnalytics = (period: DashboardPeriod) => {
  return useQuery({
    queryKey: ['dashboard', 'period', period.year, period.month],
    queryFn: () => dashboardService.getPeriodAnalytics(period),
  })
}

export const useLowStock = () => {
  return useQuery({
    queryKey: ['dashboard', 'low-stock'],
    queryFn: dashboardService.getLowStock,
  })
}

export const useDashboard = (period: DashboardPeriod) => {
  const realtimeSummary = useRealtimeSummary()
  const analytics = usePeriodAnalytics(period)
  const lowStock = useLowStock()

  const isError = realtimeSummary.isError || analytics.isError || lowStock.isError
  const isLoading = realtimeSummary.isLoading || analytics.isLoading

  const refetchAll = () =>
    Promise.all([realtimeSummary.refetch(), analytics.refetch(), lowStock.refetch()])

  return { realtimeSummary, analytics, lowStock, isError, isLoading, refetchAll }
}
