import { useMemo, useState, type KeyboardEvent } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  Edit,
  FileText,
  FilterX,
  LibraryBig,
  Loader2,
  MessageSquare,
  MessagesSquare,
  Search,
  Trash2,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useChat } from '@/context/ChatContext'
import { useArxiv, ARXIV_CATS } from '@/hooks/useArxiv'
import { groupLabel, timeLabel } from '@/lib/format'
import { toast } from '@/hooks/use-toast'
import AppShell from '@/components/AppShell'
import { DeleteDialog, RenameDialog } from '@/components/ConversationDialogs'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

const week = 7 * 24 * 60 * 60 * 1000

const ChatsTab = () => {
  const { conversations, setCurrentConversation, renameConversation, deleteConversation } = useChat()
  const [searchTerm, setSearchTerm] = useState('')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState<string | null>(null)
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const navigate = useNavigate()

  const grouped = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    const matches = conversations.filter((conversation) => {
      if (filter === 'recent' && Date.now() - new Date(conversation.updatedAt).getTime() > week) {
        return false
      }
      if (!term) return true
      return (
        conversation.title.toLowerCase().includes(term) ||
        conversation.messages.some((message) => message.content.toLowerCase().includes(term))
      )
    })
    return matches.reduce<Record<string, typeof conversations>>((groups, conversation) => {
      const key = groupLabel(conversation.updatedAt)
      ;(groups[key] ??= []).push(conversation)
      return groups
    }, {})
  }, [conversations, filter, searchTerm])

  const open = (id: string) => {
    setCurrentConversation(id)
    navigate('/chat')
  }

  const selectedTitle = conversations.find((conversation) => conversation.id === selected)?.title ?? ''

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search titles and messages…"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="pl-10"
            aria-label="Search conversations"
          />
        </div>
        <Tabs value={filter} onValueChange={setFilter} className="w-full md:w-auto">
          <TabsList>
            <TabsTrigger value="all" className="flex-1 md:flex-initial">All</TabsTrigger>
            <TabsTrigger value="recent" className="flex-1 md:flex-initial">Recent</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {Object.keys(grouped).length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-muted/40">
            <FilterX className="h-6 w-6 text-muted-foreground" />
          </span>
          <h3 className="font-medium">No conversations found</h3>
          <p className="max-w-md text-sm text-muted-foreground">
            {searchTerm ? 'Try a different search term.' : 'Start a new chat to build your library.'}
          </p>
          <Button
            onClick={() => {
              toast({ title: 'New conversation' })
              navigate('/chat')
            }}
          >
            New chat
          </Button>
        </div>
      ) : (
        Object.entries(grouped).map(([date, items]) => (
          <section key={date}>
            <h3 className="mb-3 text-sm font-medium text-muted-foreground">{date}</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {items.map((conversation) => {
                const activate = () => open(conversation.id)
                const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    activate()
                  }
                }
                return (
                  <article
                    key={conversation.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Open ${conversation.title}`}
                    onClick={activate}
                    onKeyDown={onKeyDown}
                    className="animate-rise card-hover cursor-pointer rounded-2xl border border-border/70 bg-muted/20 p-4"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground/10">
                        <MessageSquare className="h-4 w-4" />
                      </span>
                      <span className="flex gap-1" onClick={(event) => event.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label="Rename"
                          onClick={() => {
                            setSelected(conversation.id)
                            setDraft(conversation.title)
                            setRenameOpen(true)
                          }}
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 hover:text-destructive"
                          aria-label="Delete"
                          onClick={() => {
                            setSelected(conversation.id)
                            setDeleteOpen(true)
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </span>
                    </div>
                    <h4 className="truncate font-medium">{conversation.title}</h4>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {conversation.messages.length > 1
                        ? `${conversation.messages[1]?.content.slice(0, 100)}…`
                        : 'No messages yet'}
                    </p>
                    <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {timeLabel(conversation.updatedAt)}
                      <span className="mx-1">·</span>
                      {conversation.messages.length} messages
                    </p>
                  </article>
                )
              })}
            </div>
          </section>
        ))
      )}

      <RenameDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        value={draft}
        onSave={(value) => selected && renameConversation(selected, value)}
      />
      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={() => selected && deleteConversation(selected)}
      />
    </div>
  )
}

const ArxivTab = () => {
  const { papers, isLoading, query, setQuery, search } = useArxiv()

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault()
          search(query.startsWith('cat:') || query.startsWith('all:') ? query : `all:${query}`)
        }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search arXiv — try ‘diffusion’ or ‘cat:cs.AI’"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-10"
            aria-label="Search arXiv"
          />
        </div>
        <div className="flex gap-2">
          <Button type="submit">Search</Button>
          <Button
            type="button"
            variant="outline"
            className="gap-1.5"
            onClick={() => window.open('https://arxiv.org', '_blank', 'noopener,noreferrer')}
          >
            arxiv.org <ArrowUpRight className="h-4 w-4" />
          </Button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        {ARXIV_CATS.map((category) => (
          <Button
            key={category.id}
            variant="secondary"
            size="sm"
            onClick={() => {
              setQuery(`cat:${category.id}`)
              search(`cat:${category.id}`)
            }}
          >
            {category.label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <p className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Querying arXiv…
        </p>
      ) : papers.length === 0 ? (
        <p className="py-14 text-center text-sm text-muted-foreground">
          No papers found. Try another query.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {papers.map((paper) => (
            <article
              key={paper.id}
              className="animate-rise card-hover flex flex-col gap-2 rounded-2xl border border-border/70 bg-muted/20 p-4"
            >
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <FileText className="h-3.5 w-3.5" /> arXiv:{paper.id} · {paper.published}
              </p>
              <h4 className="font-medium leading-snug">{paper.title}</h4>
              <p className="truncate text-xs text-muted-foreground">
                {paper.authors.slice(0, 4).join(', ')}
                {paper.authors.length > 4 && ` +${paper.authors.length - 4} more`}
              </p>
              <p className="line-clamp-3 text-sm text-muted-foreground">{paper.summary}</p>
              <div className="mt-auto flex gap-2 pt-2">
                <Button size="sm" variant="outline" className="gap-1.5" asChild>
                  <a href={paper.absUrl} target="_blank" rel="noopener noreferrer">
                    <BookOpen className="h-3.5 w-3.5" /> Abstract
                  </a>
                </Button>
                <Button size="sm" variant="outline" className="gap-1.5" asChild>
                  <a href={paper.pdfUrl} target="_blank" rel="noopener noreferrer">
                    PDF <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

const Library = () => {
  const [tab, setTab] = useState('chats')

  return (
    <AppShell
      header={
        <div className="shrink-0 border-b border-border/60 bg-background px-4 py-4 sm:px-6">
          <h1 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight sm:text-2xl">
            <LibraryBig className="h-5 w-5" /> Library
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Chats and research papers, side by side</p>
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="chats" className="gap-1.5">
              <MessagesSquare className="h-4 w-4" /> Chats
            </TabsTrigger>
            <TabsTrigger value="arxiv" className="gap-1.5">
              <BookOpen className="h-4 w-4" /> arXiv
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {tab === 'chats' ? <ChatsTab /> : <ArxivTab />}
      </div>
    </AppShell>
  )
}

export default Library
