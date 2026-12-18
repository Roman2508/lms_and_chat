import type { ChatRepository } from "@/modules/chat/services/chat-repository"
import type { LmsRepository } from "@/modules/lms/services/lms-repository"

export type AccessAction = "read" | "edit"

export type EmsRole = { key: string; name?: string }

export type EmsUser = {
  id: number
  name: string
  email: string
  picture: string | null
  roles: EmsRole[]
  teacher: { id: number; firstName: string; middleName: string; lastName: string; cycleCommission?: string } | null
  student: { id: number; name: string; group: { id: number; name: string } } | null
}

export type EmsReference = { id: number; name: string }

export type EmsGroup = EmsReference & {
  courseNumber?: number
  yearOfAdmission?: number
  formOfEducation?: "Денна" | "Заочна"
  status?: "Активний" | "Архів"
}

export type EmsSubject = EmsReference & {
  semesterNumber?: number
  isElective?: boolean
  plan?: { id: number }
}

export type PageResult<T> = {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type SharedModuleRuntime = {
  currentUser: EmsUser
  organizationId?: number | string
  can: (resource: string, action: AccessAction) => boolean
  navigate: (to: string) => void
}

/**
 * Contract for a cross-module hand-off (for example: open a direct chat with a student
 * from an LMS submission review). Modules must never import each other directly.
 */
export type ChatHandoff = {
  userId?: number
  conversationId?: number
}

export type LmsModuleRuntime = SharedModuleRuntime & {
  repository: LmsRepository
  openChat?: (handoff: ChatHandoff) => void
}

export type ChatModuleRuntime = SharedModuleRuntime & {
  repository: ChatRepository
}
