import { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { posService } from '../services/pos.service'

export const usePOSSearch = (initialQuery?: string) => {
  const [query, setQuery] = useState(initialQuery ?? '')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setDebouncedQuery(query), 300)
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [query])

  const { data: results, isLoading } = useQuery({
    queryKey: ['pos', 'items', 'search', debouncedQuery],
    queryFn: () => posService.getAvailableItems(debouncedQuery || undefined),
    enabled: debouncedQuery.length >= 0,
  })

  return { query, setQuery, results: results ?? [], isLoading }
}
