export type MessageRole = 'user' | 'assistant' | 'system'

export interface Message {
  id: string
  role: MessageRole
  content: string
  timestamp: string
  isLoading?: boolean
}

export interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: string
  updatedAt: string
}

export interface NewsItem {
  id: string
  title: string
  description: string
  source: string
  author?: string
  imageUrl: string
  date: string
  category: string
  url: string
  commentCount?: number
}

export interface Paper {
  id: string
  title: string
  authors: string[]
  summary: string
  published: string
  absUrl: string
  pdfUrl: string
}

export interface ApiConfig {
  demo: boolean
  gemini: boolean
  news: boolean
}
