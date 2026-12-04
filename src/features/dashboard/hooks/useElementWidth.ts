import { useCallback, useEffect, useRef, useState } from 'react'

export const useElementWidth = () => {
  const ref = useRef<HTMLDivElement | null>(null)
  const [width, setWidth] = useState(0)

  const measure = useCallback(() => {
    if (ref.current) setWidth(ref.current.clientWidth)
  }, [])

  useEffect(() => {
    measure()
    if (!ref.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => measure())
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [measure])

  return { ref, width }
}
