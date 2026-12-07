import type { EmsUser, PageResult } from "@/integration/contracts"

import type {
  Conversation,
  ConversationFilter,
  ConversationSummary,
  Message,
  MessageSendInput,
} from "../model/types"

export type { MessageSendInput } from "../model/types"

export type ConversationQuery = {
  search?: string
  filter?: ConversationFilter
  page?: number
  limit?: number
}

export type MessageQuery = {
  conversationId: number
  page?: number
  limit?: number
}

export type CreateConversationInput = {
  type: Conversation["type"]
  title?: string
  memberIds: number[]
}

export type UpdateConversationInput = {
  conversationId: number
  title?: string
  pinned?: boolean
  muted?: boolean
}

export type AddMembersInput = {
  conversationId: number
  memberIds: number[]
}

/**
 * Chat data access contract. No realtime transport is simulated here —
 * a future EMS adapter will provide it behind the same interface.
 */
export type ChatRepository = {
  listConversations: (query: ConversationQuery) => Promise<PageResult<ConversationSummary>>
  getConversation: (conversationId: number) => Promise<Conversation | null>
  listMessages: (query: MessageQuery) => Promise<PageResult<Message>>
  listMembers: (conversationId: number) => Promise<EmsUser[]>
  listUsers: (search?: string) => Promise<EmsUser[]>
  sendMessage: (input: MessageSendInput) => Promise<Message>
  deleteMessage: (messageId: number) => Promise<void>
  reactToMessage: (messageId: number, emoji: string, userId?: number) => Promise<void>
  markRead: (conversationId: number) => Promise<void>
  createConversation: (input: CreateConversationInput) => Promise<Conversation>
  updateConversation: (input: UpdateConversationInput) => Promise<Conversation>
  addMembers: (input: AddMembersInput) => Promise<Conversation>
  removeMember: (conversationId: number, memberId: number) => Promise<Conversation>
  leaveConversation: (conversationId: number) => Promise<void>
}
