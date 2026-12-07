import type { EmsUser, PageResult } from "@/integration/contracts"
import type { Conversation, ConversationSummary, Message } from "@/modules/chat/model/types"
import type {
  AddMembersInput,
  ChatRepository,
  ConversationQuery,
  CreateConversationInput,
  MessageQuery,
  MessageSendInput,
  UpdateConversationInput,
} from "@/modules/chat/services/chat-repository"

import { resolveConversationTitle } from "@/modules/chat/model/transforms"

import { mockConversations, mockMessages } from "./fixtures/chat/conversations"
import { mockStudents, mockTeachers } from "./fixtures/lms/entities"

const LATENCY_MS = 160

function delay<T>(value: T, latency = LATENCY_MS): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), latency)
  })
}

function paginate<T>(items: T[], page = 1, limit = 50): PageResult<T> {
  const safePage = Math.max(1, page)
  const safeLimit = Math.max(1, limit)
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / safeLimit))
  const start = (safePage - 1) * safeLimit

  return {
    items: items.slice(start, start + safeLimit),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages,
  }
}

type ChatState = {
  conversations: Conversation[]
  messages: Message[]
  readState: Map<string, number>
  usersById: Map<number, EmsUser>
}

function createChatState(): ChatState {
  const usersById = new Map<number, EmsUser>()

  for (const user of [...mockTeachers, ...mockStudents]) {
    usersById.set(user.id, user)
  }

  return {
    conversations: [...mockConversations],
    messages: [...mockMessages],
    readState: new Map<string, number>(),
    usersById,
  }
}

/**
 * In-memory Chat repository used by the standalone preview.
 * It publishes local in-memory updates only — no realtime transport is simulated.
 */
export function createMockChatRepository(currentUserId: number): ChatRepository {
  const state = createChatState()

  const readKey = (conversationId: number, userId: number) => `${conversationId}:${userId}`

  const participantsOf = (conversation: Conversation): EmsUser[] =>
    conversation.memberIds
      .map((memberId) => state.usersById.get(memberId))
      .filter((user): user is EmsUser => Boolean(user))

  const messagesOf = (conversationId: number) =>
    state.messages
      .filter((message) => message.conversationId === conversationId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  const buildSummary = (conversation: Conversation): ConversationSummary => {
    const participants = participantsOf(conversation)
    const conversationMessages = messagesOf(conversation.id)
    const visibleMessages = conversationMessages.filter((message) => !message.deleted)
    const lastMessage = visibleMessages[visibleMessages.length - 1] ?? null
    const lastRead = state.readState.get(readKey(conversation.id, currentUserId)) ?? 0
    const unreadCount = visibleMessages.filter((message) => message.id > lastRead).length

    return {
      conversation,
      title: resolveConversationTitle(conversation, participants, currentUserId),
      participants,
      lastMessage,
      unreadCount,
      muted: conversation.muted,
      pinned: conversation.pinned,
      lastSeenAt: lastMessage?.createdAt ?? null,
    }
  }

  const findIndex = (conversationId: number) =>
    state.conversations.findIndex((conversation) => conversation.id === conversationId)

  return {
    listConversations: async (query: ConversationQuery) => {
      const summaries = state.conversations
        .filter((conversation) => conversation.memberIds.includes(currentUserId))
        .map(buildSummary)
        .sort((a, b) => {
          if (a.pinned !== b.pinned) {
            return a.pinned ? -1 : 1
          }

          const left = a.lastMessage?.createdAt ?? a.conversation.createdAt
          const right = b.lastMessage?.createdAt ?? b.conversation.createdAt

          return right.localeCompare(left)
        })

      const search = query.search?.trim().toLowerCase() ?? ""

      const filtered = summaries.filter((summary) => {
        const matchesFilter =
          query.filter === undefined ||
          query.filter === "all" ||
          (query.filter === "unread" && summary.unreadCount > 0) ||
          (query.filter === "direct" && summary.conversation.type === "direct") ||
          (query.filter === "group" && summary.conversation.type === "group")

        if (!matchesFilter) {
          return false
        }

        if (!search) {
          return true
        }

        return (
          summary.title.toLowerCase().includes(search) ||
          (summary.lastMessage?.text.toLowerCase().includes(search) ?? false)
        )
      })

      return delay(paginate(filtered, query.page, query.limit))
    },

    getConversation: async (conversationId: number) =>
      delay(state.conversations.find((conversation) => conversation.id === conversationId) ?? null),

    listMessages: async (query: MessageQuery) =>
      delay(paginate(messagesOf(query.conversationId), query.page, query.limit)),

    listMembers: async (conversationId: number) => {
      const conversation = state.conversations.find((item) => item.id === conversationId)

      return delay(conversation ? participantsOf(conversation) : [])
    },

    listUsers: async (search?: string) => {
      const normalized = search?.trim().toLowerCase() ?? ""
      const pool = [...mockTeachers, ...mockStudents].filter((user) => user.id !== currentUserId)

      return delay(
        pool.filter(
          (user) =>
            !normalized ||
            user.name.toLowerCase().includes(normalized) ||
            user.email.toLowerCase().includes(normalized),
        ),
      )
    },

    markRead: async (conversationId: number) => {
      const conversationMessages = messagesOf(conversationId)
      const last = conversationMessages[conversationMessages.length - 1]

      state.readState.set(readKey(conversationId, currentUserId), last?.id ?? 0)

      return delay(undefined)
    },

    sendMessage: async (input: MessageSendInput) => {
      const text = input.text.trim()

      if (!text && !input.attachments?.length && !input.voice) {
        throw new Error("Порожнє повідомлення не можна надіслати")
      }
      const author = state.usersById.get(currentUserId)
      const message: Message = {
        id: state.messages.length + 7000,
        conversationId: input.conversationId,
        authorId: currentUserId,
        authorName: author?.name ?? "Користувач",
        authorLabel: author?.name.split(" ")[0] ?? "Користувач",
        kind: input.voice ? "voice" : "text",
        text,
        voice: input.voice,
        reactions: {},
        forwardedFrom: input.forwardedFrom,
        createdAt: new Date().toISOString(),
        replyToId: input.replyToId ?? null,
        deleted: false,
        online: true,
      }

      state.messages.push(message)

      return delay(message)
    },


    deleteMessage: async (messageId: number) => {
      const index = state.messages.findIndex((message) => message.id === messageId)

      if (index !== -1) {
        state.messages[index] = { ...state.messages[index], deleted: true }
      }

      return delay(undefined)
    },

    reactToMessage: async (messageId: number, emoji: string, userId = currentUserId) => {
      const index = state.messages.findIndex((message) => message.id === messageId)

      if (index === -1 || state.messages[index].deleted) {
        return delay(undefined)
      }

      const current = state.messages[index]
      const reactions = { ...(current.reactions ?? {}) }
      const previousEmoji = Object.keys(reactions).find((key) =>
        reactions[key]?.includes(userId),
      )

      if (previousEmoji) {
        reactions[previousEmoji] = reactions[previousEmoji].filter((id) => id !== userId)
        if (reactions[previousEmoji].length === 0) {
          delete reactions[previousEmoji]
        }
      }

      if (previousEmoji !== emoji) {
        reactions[emoji] = [...(reactions[emoji] ?? []), userId]
      }

      state.messages[index] = { ...current, reactions }
      return delay(undefined)
    },

    createConversation: async (input: CreateConversationInput) => {
      const memberIds = Array.from(new Set([...input.memberIds, currentUserId]))
      const conversation: Conversation = {
        id: state.conversations.length + 5500,
        type: input.type,
        title: input.title ?? "",
        memberIds,
        ownerId: input.type === "group" ? currentUserId : null,
        createdAt: new Date().toISOString(),
        pinned: false,
        muted: false,
        color: null,
      }

      state.conversations.push(conversation)

      return delay(conversation)
    },

    updateConversation: async (input: UpdateConversationInput) => {
      const index = findIndex(input.conversationId)

      if (index === -1) {
        throw new Error("Чат не знайдено")
      }

      const updated: Conversation = {
        ...state.conversations[index],
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.pinned === undefined ? {} : { pinned: input.pinned }),
        ...(input.muted === undefined ? {} : { muted: input.muted }),
      }

      state.conversations[index] = updated

      return delay(updated)
    },

    addMembers: async (input: AddMembersInput) => {
      const index = findIndex(input.conversationId)

      if (index === -1) {
        throw new Error("Чат не знайдено")
      }

      const updated: Conversation = {
        ...state.conversations[index],
        memberIds: Array.from(new Set([...state.conversations[index].memberIds, ...input.memberIds])),
      }

      state.conversations[index] = updated

      return delay(updated)
    },

    removeMember: async (conversationId: number, memberId: number) => {
      const index = findIndex(conversationId)

      if (index === -1) {
        throw new Error("Чат не знайдено")
      }

      const updated: Conversation = {
        ...state.conversations[index],
        memberIds: state.conversations[index].memberIds.filter((id) => id !== memberId),
      }

      state.conversations[index] = updated

      return delay(updated)
    },

    leaveConversation: async (conversationId: number) => {
      const index = findIndex(conversationId)

      if (index !== -1) {
        state.conversations[index] = {
          ...state.conversations[index],
          memberIds: state.conversations[index].memberIds.filter((id) => id !== currentUserId),
        }
      }

      return delay(undefined)
    },
  }
}
