import { useEffect, useRef } from 'react'
import { Compass, Lightbulb, MessagesSquare } from 'lucide-react'
import { useChat } from '@/context/ChatContext'
import { nowIso } from '@/lib/format'
import AppShell from '@/components/AppShell'
import ChatHeader from '@/components/ChatHeader'
import ChatMessage from '@/components/ChatMessage'
import ChatInput from '@/components/ChatInput'

const SUGGESTIONS = [
  { icon: MessagesSquare, title: 'Ask anything', body: 'Clear explanations for complex topics', prompt: 'Explain something fascinating in science.' },
  { icon: Compass, title: 'Find information', body: 'Facts, data, and useful resources', prompt: 'What are the biggest AI breakthroughs right now?' },
  { icon: Lightbulb, title: 'Create', body: 'Brainstorm ideas, drafts, and more', prompt: 'Give me 5 creative project ideas.' },
]

const ChatUI = () => {
  const { currentConversation, sendMessage, isGenerating, streamText } = useChat()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [currentConversation?.messages.length, streamText])

  if (!currentConversation) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        Loading your conversations…
      </div>
    )
  }

  const isFresh = currentConversation.messages.length <= 1

  return (
    <div className="flex h-full flex-col">
      <ChatHeader title={currentConversation.title} />
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
          {isFresh && !isGenerating ? (
            <div className="flex flex-col items-center gap-8 py-8 text-center sm:py-14">
              <h1 className="animate-rise text-balance font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                What do you want to know?
              </h1>
              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
                {SUGGESTIONS.map(({ icon: Icon, title, body, prompt }, index) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="animate-rise card-hover flex flex-col gap-2 rounded-2xl border border-border/70 bg-muted/20 p-4 text-left"
                    style={{ animationDelay: `${80 + index * 70}ms` }}
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground/10">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="font-medium">{title}</span>
                    <span className="text-sm text-muted-foreground">{body}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {currentConversation.messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))}
              {isGenerating && (
                <ChatMessage
                  message={{
                    id: 'streaming',
                    role: 'assistant',
                    content: streamText,
                    timestamp: nowIso(),
                    isLoading: streamText.length === 0,
                  }}
                />
              )}
              <div ref={bottomRef} />
            </>
          )}
        </div>
      </div>
      <ChatInput />
    </div>
  )
}

const Index = () => (
  <AppShell>
    <ChatUI />
  </AppShell>
)

export default Index
