import { useEffect, useRef, useState, type FC, type FormEvent } from 'react'
import { ArrowUp, Square } from 'lucide-react'
import { useChat } from '@/context/ChatContext'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ChatInputProps {
  className?: string
}

const ChatInput: FC<ChatInputProps> = ({ className }) => {
  const [message, setMessage] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const { sendMessage, isGenerating, stopGenerating } = useChat()

  useEffect(() => {
    const element = inputRef.current
    if (!element) return
    element.style.height = '0px'
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`
  }, [message])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!message.trim() || isGenerating) return
    const text = message.trim()
    setMessage('')
    await sendMessage(text)
    inputRef.current?.focus()
  }

  return (
    <div className={cn('border-t border-border/60 bg-background p-3 sm:p-4', className)}>
      <form onSubmit={submit} className="mx-auto w-full max-w-3xl">
        <div className="flex items-end gap-2 rounded-2xl border border-border bg-muted/30 p-2 pl-4 transition-colors focus-within:border-foreground/30">
          <textarea
            ref={inputRef}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void submit(event)
              }
            }}
            placeholder="Message Eclipse…"
            rows={1}
            aria-label="Message Eclipse"
            className="max-h-[160px] min-h-[44px] flex-1 resize-none bg-transparent py-2 text-[15px] placeholder:text-muted-foreground focus:outline-none"
          />
          {isGenerating ? (
            <Button
              type="button"
              size="icon"
              onClick={stopGenerating}
              aria-label="Stop generating"
              className="h-9 w-9 shrink-0 rounded-full"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              disabled={!message.trim()}
              aria-label="Send message"
              className="h-9 w-9 shrink-0 rounded-full"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
          )}
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Enter to send · Shift+Enter for a new line · Eclipse can make mistakes
        </p>
      </form>
    </div>
  )
}

export default ChatInput
