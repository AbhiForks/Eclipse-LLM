/* eslint-disable react-refresh/only-export-components -- context + hook are consumed together */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { api, streamChat } from '@/lib/api'
import { nowIso, titleFromMessage } from '@/lib/format'
import type { Conversation, Message } from '@/lib/types'
import { toast } from '@/hooks/use-toast'

interface ChatContextType {
  conversations: Conversation[]
  currentConversation: Conversation | null
  isGenerating: boolean
  streamText: string
  createNewConversation: () => void
  setCurrentConversation: (id: string) => void
  sendMessage: (content: string) => Promise<void>
  stopGenerating: () => void
  renameConversation: (id: string, newTitle: string) => void
  deleteConversation: (id: string) => void
  shareConversation: (id: string) => void
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

const newId = () =>
  (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)).slice(0, 11)

const greeting = (): Message => ({
  id: newId(),
  role: 'assistant',
  content: "Hi, I'm Eclipse.\n\nHow can I help you today?",
  timestamp: nowIso(),
})

const blankConversation = (): Conversation => {
  const now = nowIso()
  return {
    id: newId(),
    title: 'New conversation',
    messages: [greeting()],
    createdAt: now,
    updatedAt: now,
  }
}

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [streamText, setStreamText] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  const currentConversation = conversations.find((c) => c.id === currentId) ?? null

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const list = await api.conversations.list()
        if (cancelled) return
        if (list.length === 0) {
          const created = await api.conversations.create(blankConversation())
          if (cancelled) return
          setConversations([created])
          setCurrentId(created.id)
          return
        }
        setConversations(list)
        const requested = new URLSearchParams(window.location.search).get('c')
        setCurrentId(list.some((c) => c.id === requested) ? requested! : list[0].id)
      } catch {
        if (cancelled) return
        const local = blankConversation()
        setConversations([local])
        setCurrentId(local.id)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const save = useCallback((conversation: Conversation) => {
    setConversations((prev) =>
      prev.map((item) => (item.id === conversation.id ? conversation : item)),
    )
    void api.conversations.save(conversation).catch(() => {})
  }, [])

  const createNewConversation = useCallback(() => {
    const conversation = blankConversation()
    setConversations((prev) => [conversation, ...prev])
    setCurrentId(conversation.id)
    void api.conversations.create(conversation).catch(() => {})
  }, [])

  const setCurrentConversation = useCallback((id: string) => {
    setCurrentId(id)
  }, [])

  const sendMessage = useCallback(
    async (content: string) => {
      const conversation = currentConversation
      const trimmed = content.trim()
      if (!conversation || !trimmed || isGenerating) return

      const userMessage: Message = {
        id: newId(),
        role: 'user',
        content: trimmed,
        timestamp: nowIso(),
      }
      const pending: Conversation = {
        ...conversation,
        messages: [...conversation.messages, userMessage],
        updatedAt: nowIso(),
      }
      save(pending)
      setIsGenerating(true)
      setStreamText('')
      const controller = new AbortController()
      abortRef.current = controller

      try {
        const history = pending.messages
          .slice(0, -1)
          .slice(-12)
          .map(({ role, content: text }) => ({ role, content: text }))
        const reply = await streamChat(trimmed, history, {
          signal: controller.signal,
          onDelta: (delta) => setStreamText((previous) => previous + delta),
        })

        const answer: Message = {
          id: newId(),
          role: 'assistant',
          content: reply || 'I could not generate a response.',
          timestamp: nowIso(),
        }
        const isFirstQuestion = pending.messages.filter((m) => m.role === 'user').length === 1
        save({
          ...pending,
          title: isFirstQuestion ? titleFromMessage(trimmed) : pending.title,
          messages: [...pending.messages, answer],
          updatedAt: nowIso(),
        })
      } catch (error) {
        if (controller.signal.aborted) {
          save({ ...pending, updatedAt: nowIso() })
        } else {
          toast({
            title: 'Message failed',
            description: 'The Rust gateway could not complete this request.',
            variant: 'destructive',
          })
          save({
            ...pending,
            messages: [
              ...pending.messages,
              {
                id: newId(),
                role: 'assistant',
                content: 'Sorry, something went wrong. Please try again.',
                timestamp: nowIso(),
              },
            ],
            updatedAt: nowIso(),
          })
        }
      } finally {
        setIsGenerating(false)
        setStreamText('')
        abortRef.current = null
      }
    },
    [currentConversation, isGenerating, save],
  )

  const stopGenerating = useCallback(() => abortRef.current?.abort(), [])

  const renameConversation = useCallback(
    (id: string, newTitle: string) => {
      if (!newTitle.trim()) {
        toast({ title: 'Error', description: 'Title cannot be empty', variant: 'destructive' })
        return
      }
      const conversation = conversations.find((c) => c.id === id)
      if (conversation) save({ ...conversation, title: newTitle.trim(), updatedAt: nowIso() })
      toast({ title: 'Conversation renamed' })
    },
    [conversations, save],
  )

  const deleteConversation = useCallback(
    (id: string) => {
      const remaining = conversations.filter((c) => c.id !== id)
      setConversations(remaining)
      void api.conversations.remove(id).catch(() => {})
      if (currentId === id) {
        if (remaining.length > 0) {
          setCurrentId(remaining[0].id)
        } else {
          const conversation = blankConversation()
          setConversations([conversation])
          setCurrentId(conversation.id)
          void api.conversations.create(conversation).catch(() => {})
        }
      }
      toast({ title: 'Conversation deleted' })
    },
    [conversations, currentId],
  )

  const shareConversation = useCallback((id: string) => {
    const link = `${window.location.origin}/chat?c=${encodeURIComponent(id)}`
    void navigator.clipboard?.writeText(link).catch(() => {})
    toast({ title: 'Link copied', description: link })
  }, [])

  const value = useMemo(
    () => ({
      conversations,
      currentConversation,
      isGenerating,
      streamText,
      createNewConversation,
      setCurrentConversation,
      sendMessage,
      stopGenerating,
      renameConversation,
      deleteConversation,
      shareConversation,
    }),
    [
      conversations,
      currentConversation,
      isGenerating,
      streamText,
      createNewConversation,
      setCurrentConversation,
      sendMessage,
      stopGenerating,
      renameConversation,
      deleteConversation,
      shareConversation,
    ],
  )

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

export const useChat = () => {
  const context = useContext(ChatContext)
  if (!context) throw new Error('useChat must be used within a ChatProvider')
  return context
}
