export const JAKARTA_TIME_ZONE = 'Asia/Jakarta'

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

export const jakartaStartOfDay = (date: Date = new Date()): Date => {
  const ymd = jakartaDateString(date)
  return new Date(`${ymd}T00:00:00+07:00`)
}

export const jakartaStartOfMonth = (date: Date = new Date()): Date => {
  const ymd = jakartaDateString(date)
  return new Date(`${ymd.slice(0, 7)}-01T00:00:00+07:00`)
}

export const addDays = (date: Date, days: number): Date => {
  const next = new Date(date)
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

export const lastNDates = (days: number): string[] => {
  const today = jakartaStartOfDay()
  const result: string[] = []
  for (let i = days - 1; i >= 0; i--) {
    result.push(jakartaDateString(addDays(today, -i)))
  }
  return result
}

export const jakartaDayLabel = (ymd: string): string => {
  const date = new Date(`${ymd}T12:00:00+07:00`)
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    timeZone: JAKARTA_TIME_ZONE,
  }).format(date)
}

export const jakartaShortDate = (ymd: string): string => {
  const date = new Date(`${ymd}T12:00:00+07:00`)
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    timeZone: JAKARTA_TIME_ZONE,
  }).format(date)
}

export const jakartaYearMonth = (ymd: string): string => ymd.slice(0, 7)
