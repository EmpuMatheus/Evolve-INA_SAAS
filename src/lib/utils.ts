import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

export const formatPrice = (val: number | null | undefined): string => {
  if (val == null || isNaN(Number(val))) return 'Rp 0'
  return `Rp ${Number(val).toLocaleString('id-ID')}`
}
