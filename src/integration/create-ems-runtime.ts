import type { ChatRepository } from "@/modules/chat/services/chat-repository"
import type { LmsRepository } from "@/modules/lms/services/lms-repository"

import type {
  AccessAction,
  ChatHandoff,
  ChatModuleRuntime,
  EmsUser,
  LmsModuleRuntime,
} from "./contracts"

export type EmsRuntimeInput = {
  currentUser: EmsUser
  organizationId?: number | string
  can: (resource: string, action: AccessAction) => boolean
  navigate: (to: string) => void
  lmsRepository: LmsRepository
  chatRepository: ChatRepository
  openChat?: (handoff: ChatHandoff) => void
}

/**
 * Composition adapter for the future EMS integration.
 * It only wires existing EMS primitives (current user, permission helper, navigation)
 * with the module repositories — it renders no UI.
 */
export function createEmsRuntime(input: EmsRuntimeInput): {
  lms: LmsModuleRuntime
  chat: ChatModuleRuntime
} {
  const shared = {
    currentUser: input.currentUser,
    organizationId: input.organizationId,
    can: input.can,
    navigate: input.navigate,
  }

  return {
    lms: {
      ...shared,
      repository: input.lmsRepository,
      openChat: input.openChat,
    },
    chat: {
      ...shared,
      repository: input.chatRepository,
    },
  }
}
