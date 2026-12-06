import { Bot, User } from 'lucide-react'
import type { FC } from 'react'
import type { Message } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ChatMessageProps {
  message: Message
}

const renderContent = (content: string) =>
  content.split(/(```[\s\S]*?```)/g).map((part, index) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      const code = part.slice(3, -3).replace(/^[\w-]+\n/, '')
      return (
        <pre key={index} className="my-2 overflow-x-auto rounded-xl bg-background/40 p-3 text-xs leading-relaxed">
          <code>{code}</code>
        </pre>
      )
    }
    return (
      <p key={index} className="whitespace-pre-wrap break-words">
        {part}
      </p>
    )
  })

const ChatMessage: FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === 'user'

  return (
    <div className={cn('animate-rise flex w-full gap-3', isUser && 'flex-row-reverse')}>
      <div
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border',
          isUser ? 'border-transparent bg-foreground text-background' : 'border-border bg-muted text-foreground',
        )}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <div
        className={cn(
          'min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed sm:max-w-[75%]',
          isUser
            ? 'rounded-br-md bg-foreground text-background'
            : 'rounded-bl-md border border-border/70 bg-muted/40',
        )}
      >
        {message.isLoading ? (
          <span className="flex h-6 items-center gap-1.5" aria-label="Thinking">
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                className="animate-dot h-1.5 w-1.5 rounded-full bg-current"
                style={{ animationDelay: `${index * 0.18}s` }}
              />
            ))}
          </span>
        ) : (
          renderContent(message.content)
        )}
      </div>
    </div>
  )
}

export default ChatMessage
