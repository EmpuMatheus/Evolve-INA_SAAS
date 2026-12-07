import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { jakartaNowPeriod, MONTH_NAMES_ID } from '@/features/dashboard/lib/date'

interface DashboardPeriodFilterProps {
  month: number
  year: number
  onMonthChange: (month: number) => void
  onYearChange: (year: number) => void
  onReset: () => void
}

const YEAR_SPAN = 5

export const DashboardPeriodFilter = ({
  month,
  year,
  onMonthChange,
  onYearChange,
  onReset,
}: DashboardPeriodFilterProps) => {
  const currentYear = jakartaNowPeriod().year
  const years = Array.from({ length: YEAR_SPAN * 2 + 1 }, (_, index) => currentYear + YEAR_SPAN - index)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={String(month)} onValueChange={(value) => onMonthChange(Number(value))}>
        <SelectTrigger className="w-36" aria-label="Pilih bulan">
          <span>{MONTH_NAMES_ID[month]}</span>
        </SelectTrigger>
        <SelectContent>
          {MONTH_NAMES_ID.map((name, index) => (
            <SelectItem key={name} value={String(index)}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={String(year)} onValueChange={(value) => onYearChange(Number(value))}>
        <SelectTrigger className="w-24" aria-label="Pilih tahun">
          <span>{year}</span>
        </SelectTrigger>
        <SelectContent>
          {years.map((option) => (
            <SelectItem key={option} value={String(option)}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button variant="outline" size="sm" onClick={onReset} aria-label="Reset ke periode saat ini">
        <RotateCcw size={16} className="mr-2" />
        Reset
      </Button>
    </div>
  )
}
