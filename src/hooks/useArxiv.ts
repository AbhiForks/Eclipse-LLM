import { useCallback, useEffect, useState } from 'react'
import { api } from '@/lib/api'
import type { Paper } from '@/lib/types'

export const ARXIV_CATS = [
  { id: 'cs.AI', label: 'AI' },
  { id: 'cs.CL', label: 'NLP' },
  { id: 'cs.LG', label: 'ML' },
  { id: 'cs.CV', label: 'Vision' },
  { id: 'cs.RO', label: 'Robotics' },
]

export const useArxiv = () => {
  const [papers, setPapers] = useState<Paper[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [query, setQuery] = useState('cat:cs.AI')
  const [submitted, setSubmitted] = useState('cat:cs.AI')

  const search = useCallback((value: string) => {
    setSubmitted(value.trim() || 'cat:cs.AI')
  }, [])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    void api
      .arxiv(submitted)
      .then((result) => {
        if (!cancelled) setPapers(result.papers)
      })
      .catch(() => {
        if (!cancelled) setPapers([])
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [submitted])

  return { papers, isLoading, query, setQuery, search }
}
