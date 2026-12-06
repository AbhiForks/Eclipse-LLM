import { useState, type FC } from 'react'
import { Pencil, Share2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useChat } from '@/context/ChatContext'
import { DeleteDialog, RenameDialog } from '@/components/ConversationDialogs'

interface ChatHeaderProps {
  title?: string
  actions?: React.ReactNode
}

const ChatHeader: FC<ChatHeaderProps> = ({ title = 'New conversation', actions }) => {
  const { currentConversation, renameConversation, deleteConversation, shareConversation } = useChat()
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  return (
    <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-background px-3 sm:px-5">
      <h1 className="min-w-0 flex-1 truncate text-base font-medium sm:text-lg">{title}</h1>
      <div className="flex shrink-0 items-center gap-1">
        {actions ?? (
          <>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Rename conversation"
              onClick={() => setRenameOpen(true)}
            >
              <Pencil className="h-[18px] w-[18px]" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Share conversation"
              onClick={() => currentConversation && shareConversation(currentConversation.id)}
            >
              <Share2 className="h-[18px] w-[18px]" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete conversation"
              className="hover:text-destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-[18px] w-[18px]" />
            </Button>
          </>
        )}
      </div>

      <RenameDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        value={title}
        onSave={(value) => currentConversation && renameConversation(currentConversation.id, value)}
      />
      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={() => currentConversation && deleteConversation(currentConversation.id)}
      />
    </div>
  )
}

export default ChatHeader
