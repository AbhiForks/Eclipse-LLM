import { useState, type KeyboardEvent } from 'react'
import { BookOpen, Bookmark } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import SourceArt from '@/components/discover/SourceArt'
import type { NewsItem } from '@/lib/types'

const FeaturedNews = ({ news }: { news: NewsItem }) => {
  const [saved, setSaved] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)

  const open = () => {
    if (news.url) window.open(news.url, '_blank', 'noopener,noreferrer')
  }
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      open()
    }
  }

  return (
    <article
      role="link"
      tabIndex={0}
      aria-label={`Open article: ${news.title}`}
      onClick={open}
      onKeyDown={onKeyDown}
      className="animate-rise group cursor-pointer overflow-hidden rounded-2xl border border-border/70 bg-muted/20"
    >
      <div className="relative aspect-[16/8] w-full overflow-hidden sm:aspect-[16/6]">
        {news.imageUrl && !imageFailed ? (
          <img
            src={news.imageUrl}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <SourceArt source={news.source} className="h-full w-full" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-5 sm:p-6">
          <h2 className="text-balance text-xl font-semibold leading-tight sm:text-2xl">{news.title}</h2>
          <p className="line-clamp-2 max-w-2xl text-sm text-muted-foreground">{news.description}</p>
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="truncate text-xs text-muted-foreground">
              {news.source} · {news.date}
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="secondary"
                size="icon"
                aria-label={saved ? 'Unsave' : 'Save'}
                onClick={(event) => {
                  event.stopPropagation()
                  setSaved((value) => !value)
                }}
              >
                <Bookmark className={cn('h-4 w-4', saved && 'fill-foreground')} />
              </Button>
              <Button
                size="sm"
                className="gap-1.5"
                onClick={(event) => {
                  event.stopPropagation()
                  open()
                }}
              >
                <BookOpen className="h-4 w-4" /> Read
              </Button>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

export default FeaturedNews
