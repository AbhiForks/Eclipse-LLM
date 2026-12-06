/**
 * @vitest-environment jsdom
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Conversation } from '@/lib/types'
import { groupLabel, relativeTime, titleFromMessage } from '@/lib/format'
import { ChatProvider, useChat } from './ChatContext'

const makeConversation = (id: string, title: string): Conversation => ({
  id,
  title,
  messages: [{ id: `${id}-m`, role: 'assistant', content: 'Hi', timestamp: new Date().toISOString() }],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
})

const respond = (data: unknown) => ({ ok: true, status: 200, json: async () => data }) as Response

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <ChatProvider>{children}</ChatProvider>
)

describe('ChatContext', () => {
  beforeEach(() => {
    const conversations = [makeConversation('a', 'First thread'), makeConversation('b', 'Second thread')]
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === '/api/conversations' && init?.method === 'POST') {
          const created = JSON.parse(String(init.body)) as Conversation
          return respond(created)
        }
        if (url === '/api/conversations') return respond(conversations)
        if (url.startsWith('/api/conversations/')) return respond({ ok: true })
        return respond({})
      }),
    )
  })

  afterEach(() => vi.unstubAllGlobals())

  it('loads conversations from the Rust gateway', async () => {
    const Probe = () => {
      const { conversations, currentConversation } = useChat()
      return (
        <div>
          <span data-testid="count">{conversations.length}</span>
          <span data-testid="current">{currentConversation?.title}</span>
        </div>
      )
    }
    render(<Probe />, { wrapper: Wrapper })
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('2'))
    expect(screen.getByTestId('current')).toHaveTextContent('First thread')
  })

  it('creates a new conversation', async () => {
    const Probe = () => {
      const { conversations, createNewConversation } = useChat()
      return (
        <div>
          <span data-testid="count">{conversations.length}</span>
          <button type="button" onClick={createNewConversation}>Create</button>
        </div>
      )
    }
    render(<Probe />, { wrapper: Wrapper })
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('2'))
    fireEvent.click(screen.getByText('Create'))
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('3'))
  })

  it('streams a reply into the active conversation', async () => {
    const encoder = new TextEncoder()
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url === '/api/conversations') return respond([makeConversation('a', 'First thread')])
        if (url === '/api/chat') {
          const body = new ReadableStream({
            start(controller) {
              controller.enqueue(encoder.encode('data: {"delta":"Hello "}\n\n'))
              controller.enqueue(encoder.encode('data: {"delta":"world"}\n\n'))
              controller.enqueue(encoder.encode('data: [DONE]\n\n'))
              controller.close()
            },
          })
          return { ok: true, body } as Response
        }
        return respond({})
      }),
    )

    const Probe = () => {
      const { currentConversation, sendMessage, isGenerating } = useChat()
      return (
        <div>
          <span data-testid="messages">{currentConversation?.messages.length}</span>
          <span data-testid="last">{currentConversation?.messages.at(-1)?.content}</span>
          <span data-testid="generating">{String(isGenerating)}</span>
          <button type="button" onClick={() => void sendMessage('hi there')}>Send</button>
        </div>
      )
    }
    render(<Probe />, { wrapper: Wrapper })
    await waitFor(() => expect(screen.getByTestId('messages')).toHaveTextContent('1'))
    fireEvent.click(screen.getByText('Send'))
    await waitFor(() => expect(screen.getByTestId('last')).toHaveTextContent('Hello world'))
    expect(screen.getByTestId('generating')).toHaveTextContent('false')
  })
})

describe('format helpers', () => {
  it('titles a conversation from the first message', () => {
    expect(titleFromMessage('  Explain quantum tunneling\nmore text ')).toBe('Explain quantum tunneling')
    expect(titleFromMessage('x'.repeat(60)).endsWith('…')).toBe(true)
  })

  it('groups and relativises dates', () => {
    const now = new Date().toISOString()
    expect(relativeTime(now)).toBe('just now')
    expect(groupLabel(now)).toBe('Today')
  })
})
