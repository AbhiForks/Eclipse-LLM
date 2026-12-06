import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '@/lib/api'
import { toast } from '@/hooks/use-toast'
import type { NewsItem } from '@/lib/types'

export const useNewsData = (initialCategory = 'tech') => {
  const [newsItems, setNewsItems] = useState<NewsItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isFetchingMore, setIsFetchingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [activeCategory, setActiveCategory] = useState(initialCategory)
  const pageRef = useRef(1)
  const loadMoreRef = useRef<HTMLDivElement>(null)

  const fetchNews = useCallback(
    async (reset = false) => {
      const page = reset ? 1 : pageRef.current
      if (reset) {
        pageRef.current = 1
        setIsLoading(true)
        setNewsItems([])
        setHasMore(true)
      } else {
        setIsFetchingMore(true)
      }

      try {
        const result = await api.news(activeCategory, page)
        setNewsItems((previous) => (reset ? result.items : [...previous, ...result.items]))
        setHasMore(result.hasMore)
        if (!reset) pageRef.current += 1
      } catch {
        if (reset) {
          toast({
            title: 'Feed unavailable',
            description: 'Showing an offline fallback instead.',
            variant: 'destructive',
          })
        }
        setHasMore(false)
      } finally {
        setIsLoading(false)
        setIsFetchingMore(false)
      }
    },
    [activeCategory],
  )

  useEffect(() => {
    void fetchNews(true)
  }, [fetchNews])

  useEffect(() => {
    const target = loadMoreRef.current
    if (!target || isLoading || isFetchingMore || !hasMore) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void fetchNews(false)
      },
      { rootMargin: '200px' },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [isLoading, isFetchingMore, hasMore, newsItems.length, fetchNews])

  return {
    newsItems,
    isLoading,
    isFetchingMore,
    hasMore,
    activeCategory,
    loadMoreRef,
    handleCategoryChange: setActiveCategory,
    loadMore: () => void fetchNews(false),
  }
}
