export const JAKARTA_TIME_ZONE = 'Asia/Jakarta'

export const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

export const jakartaDateString = (date: Date = new Date()): string => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: JAKARTA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const year = parts.find((p) => p.type === 'year')?.value ?? '1970'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  const day = parts.find((p) => p.type === 'day')?.value ?? '01'
  return `${year}-${month}-${day}`
}

export const jakartaNowPeriod = (date: Date = new Date()): { year: number; month: number } => {
  const ymd = jakartaDateString(date)
  return { year: Number(ymd.slice(0, 4)), month: Number(ymd.slice(5, 7)) - 1 }
}

export const jakartaMonthRange = (
  year: number,
  month: number
): { start: Date; end: Date } => {
  const startMonth = String(month + 1).padStart(2, '0')
  const nextYear = month === 11 ? year + 1 : year
  const nextMonth = String(((month + 1) % 12) + 1).padStart(2, '0')

  return {
    start: new Date(`${year}-${startMonth}-01T00:00:00+07:00`),
    end: new Date(`${nextYear}-${nextMonth}-01T00:00:00+07:00`),
  }
}

export const jakartaMonthLabel = (year: number, month: number): string =>
  `${MONTH_NAMES_ID[month] ?? ''} ${year}`

export const jakartaShortDate = (ymd: string): string => {
  const date = new Date(`${ymd}T12:00:00+07:00`)
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    timeZone: JAKARTA_TIME_ZONE,
  }).format(date)
}
