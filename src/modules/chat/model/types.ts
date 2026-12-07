import type { EmsUser } from "@/integration/contracts"

export type ConversationType = "direct" | "group"

export type Conversation = {
  id: number
  type: ConversationType
  title: string
  memberIds: number[]
  ownerId: number | null
  createdAt: string
  pinned: boolean
  muted: boolean
  /** Колір групи — визначає аватар і лінію відповіді. */
  color: string | null
}

export type MessageKind = "text" | "voice" | "system" | "private_comment"

export type VoiceMessage = {
  duration: number
  waveform: number[]
  url?: string
}

export type Message = {
  id: number
  conversationId: number
  authorId: number
  authorName: string
  /** Коротке ім'я для підпису в груповому чаті (напр. «Бондаренко»). */
  authorLabel: string
  kind: MessageKind
  text: string
  voice?: VoiceMessage
  reactions?: Record<string, number[]>
  forwardedFrom?: { authorName: string }
  createdAt: string
  replyToId: number | null
  deleted: boolean
  /** Присутність автора під час написання. */
  online: boolean
}

export type AttachmentDraft = {
  id: number
  fileName: string
  sizeLabel: string
  contentType: string
}

export type ReadState = {
  conversationId: number
  userId: number
  lastReadMessageId: number
}

export type ConversationSummary = {
  conversation: Conversation
  title: string
  participants: EmsUser[]
  lastMessage: Message | null
  unreadCount: number
  muted: boolean
  pinned: boolean
  /** Час останньої активності учасника — показується у підписі діалогу. */
  lastSeenAt: string | null
}

export type ConversationFilter = "all" | "unread" | "direct" | "group"

export type MessageSendInput = {
  conversationId: number
  text: string
  replyToId?: number | null
  attachments?: AttachmentDraft[]
  voice?: VoiceMessage
  forwardedFrom?: { authorName: string }
}
