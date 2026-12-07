import type { AccessAction, EmsUser } from "@/integration/contracts"

import { resolvePrimaryRoleKey } from "@/shared/role"

export const CHAT_RESOURCES = {
  conversation: "chat.conversation",
  message: "chat.message",
  group: "chat.group",
} as const

export type ChatResource = (typeof CHAT_RESOURCES)[keyof typeof CHAT_RESOURCES]

/**
 * Maps a full resource name (`chat.message`) onto the short matrix key (`message`).
 */
const MATRIX_KEY_BY_RESOURCE = Object.fromEntries(
  Object.entries(CHAT_RESOURCES).map(([key, resource]) => [resource, key]),
) as Record<string, keyof typeof CHAT_RESOURCES>

const ROLE_ACTIONS: Record<string, Record<string, AccessAction[]>> = {
  admin: {
    conversation: ["read", "edit"],
    message: ["read", "edit"],
    group: ["read", "edit"],
  },
  teacher: {
    conversation: ["read", "edit"],
    message: ["read", "edit"],
    group: ["read", "edit"],
  },
  methodist: {
    conversation: ["read"],
    message: ["read"],
    group: ["read"],
  },
  student: {
    conversation: ["read", "edit"],
    message: ["read", "edit"],
    group: ["read", "edit"],
  },
  guest: {
    conversation: ["read"],
    message: [],
    group: [],
  },
}

export function canAccessChat(user: EmsUser, resource: ChatResource, action: AccessAction): boolean {
  const roleKey = resolvePrimaryRoleKey(user)
  const matrix = ROLE_ACTIONS[roleKey] ?? ROLE_ACTIONS.guest
  const matrixKey = MATRIX_KEY_BY_RESOURCE[resource]
  const actions = matrixKey ? (matrix[matrixKey] ?? []) : []

  return actions.includes(action)
}

export function buildChatCan(user: EmsUser): (resource: string, action: AccessAction) => boolean {
  return (resource, action) => {
    const known = Object.values(CHAT_RESOURCES) as string[]

    if (!known.includes(resource)) {
      return false
    }

    return canAccessChat(user, resource as ChatResource, action)
  }
}
