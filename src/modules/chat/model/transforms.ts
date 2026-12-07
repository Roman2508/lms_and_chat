import type { EmsUser } from "@/integration/contracts"

import type {
  Conversation,
  ConversationFilter,
  ConversationSummary,
  Message,
} from "./types"

/** Палітра кольорів аватарок — відповідає набору референсу (chCol). */
export const CHAT_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#ef4444",
  "#14b8a6",
]

export function colorForKey(key: string): string {
  const sum = [...key].reduce((total, char) => total + char.charCodeAt(0), 0)

  return CHAT_COLORS[sum % CHAT_COLORS.length]
}

export function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export function resolveConversationTitle(
  conversation: Conversation,
  participants: EmsUser[],
  currentUserId: number,
): string {
  if (conversation.type === "group") {
    return conversation.title
  }

  const peer = participants.find((participant) => participant.id !== currentUserId)

  return peer ? peer.name : conversation.title
}

export function filterConversations(
  summaries: ConversationSummary[],
  search: string,
  filter: ConversationFilter,
): ConversationSummary[] {
  const normalized = search.trim().toLowerCase()

  return summaries.filter((summary) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "unread" && summary.unreadCount > 0) ||
      (filter === "direct" && summary.conversation.type === "direct") ||
      (filter === "group" && summary.conversation.type === "group")

    if (!matchesFilter) {
      return false
    }

    if (!normalized) {
      return true
    }

    return (
      summary.title.toLowerCase().includes(normalized) ||
      (summary.lastMessage?.text.toLowerCase().includes(normalized) ?? false)
    )
  })
}

export function buildMessagePreview(summary: ConversationSummary, currentUserId: number): string {
  const last = summary.lastMessage

  if (!last) {
    return "Немає повідомлень"
  }

  if (last.kind === "system") {
    return last.text
  }

  const prefix =
    last.authorId === currentUserId
      ? "Ви: "
      : summary.conversation.type === "group"
        ? `${last.authorName}: `
        : ""

  return `${prefix}${last.text}`
}

export function groupMessagesByDay(messages: Message[]): { day: string; messages: Message[] }[] {
  const groups: { day: string; messages: Message[] }[] = []

  for (const message of messages) {
    const day = new Date(message.createdAt).toISOString().slice(0, 10)
    const last = groups[groups.length - 1]

    if (last && last.day === day) {
      last.messages.push(message)
    } else {
      groups.push({ day, messages: [message] })
    }
  }

  return groups
}

/** Коротке ім'я для підпису групового діалогу (прізвище). */
export function shortName(name: string): string {
  const parts = name.split(" ").filter(Boolean)

  return parts.length > 1 ? parts[1] : name
}

/** Чи повідомлення є продовженням попереднього (груплення за автором і часом). */
export function isGroupedWith(previous: Message | undefined, current: Message): boolean {
  if (!previous || previous.kind === "system" || current.kind === "system") {
    return false
  }

  const sameDay = new Date(previous.createdAt).toDateString() === new Date(current.createdAt).toDateString()
  const withinFiveMinutes = new Date(current.createdAt).getTime() - new Date(previous.createdAt).getTime() < 300000

  return previous.authorId === current.authorId && sameDay && withinFiveMinutes
}
