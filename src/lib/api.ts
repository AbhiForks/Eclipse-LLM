import type { ApiConfig, Conversation, NewsItem, Paper } from './types'

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, init)
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
  return (await response.json()) as T
}

const jsonPost = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
})

export const api = {
  config: () => request<ApiConfig>('/api/config'),

  news: (category: string, page = 1, signal?: AbortSignal) =>
    request<{ items: NewsItem[]; hasMore: boolean }>(
      `/api/news?category=${encodeURIComponent(category)}&page=${page}`,
      { signal },
    ),

  arxiv: (query: string, signal?: AbortSignal) =>
    request<{ papers: Paper[] }>(
      `/api/arxiv?query=${encodeURIComponent(query)}`,
      { signal },
    ),

  conversations: {
    list: () => request<Conversation[]>('/api/conversations'),
    create: (conversation: Conversation) =>
      request<Conversation>('/api/conversations', jsonPost('POST', conversation)),
    save: (conversation: Conversation) =>
      request<Conversation>(
        `/api/conversations/${encodeURIComponent(conversation.id)}`,
        jsonPost('PATCH', conversation),
      ),
    remove: (id: string) =>
      fetch(`/api/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },
}

interface StreamOptions {
  onDelta?: (text: string) => void
  signal?: AbortSignal
}

/** Consume the Rust gateway's SSE chat stream; returns the complete reply. */
export const streamChat = async (
  message: string,
  history: { role: string; content: string }[],
  { onDelta, signal }: StreamOptions = {},
): Promise<string> => {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history }),
    signal,
  })
  if (!response.ok || !response.body) throw new Error('Chat request failed')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let boundary: number
    while ((boundary = buffer.indexOf('\n\n')) !== -1) {
      const event = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      const line = event.split('\n').find((item) => item.startsWith('data:'))
      if (!line) continue
      const data = line.slice(5).trim()
      if (!data || data === '[DONE]') continue
      try {
        const parsed = JSON.parse(data) as { delta?: string }
        if (parsed.delta) {
          full += parsed.delta
          onDelta?.(parsed.delta)
        }
      } catch {
        // Ignore non-chat keepalive frames.
      }
    }
  }
  return full
}
