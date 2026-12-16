import type { EmsUser } from "@/integration/contracts"

import { buildChatCan } from "@/modules/chat/model/permissions"
import { buildLmsCan } from "@/modules/lms/model/permissions"

import { mockStudents, mockTeachers } from "./fixtures/lms/entities"
import { createMockChatRepository } from "./mock-chat-repository"
import { createMockLmsRepository } from "./mock-lms-repository"

export type MockRoleKey = "admin" | "teacher" | "student"

export type MockIdentity = {
  key: MockRoleKey
  label: string
  user: EmsUser
}

export const mockIdentities: MockIdentity[] = [
  {
    key: "admin",
    label: "Адміністратор",
    user: {
      id: 1,
      name: "Адміністратор системи",
      email: "admin@university.edu.ua",
      picture: null,
      roles: [{ key: "root_admin", name: "Адміністратор" }],
      teacher: null,
      student: null,
    },
  },
  {
    key: "teacher",
    label: "Викладач",
    user: mockTeachers[0],
  },
  {
    key: "student",
    label: "Студент",
    user: mockStudents[0],
  },
]

export function findMockIdentity(key: MockRoleKey): MockIdentity {
  return mockIdentities.find((identity) => identity.key === key) ?? mockIdentities[0]
}

/**
 * Preview-only runtime factory. It replaces the EMS runtime with mock repositories
 * so that both modules can be exercised without a backend.
 */
export function createMockModuleRuntimes(key: MockRoleKey) {
  const identity = findMockIdentity(key)
  const user = identity.user

  const base = {
    currentUser: user,
    organizationId: undefined,
    navigate: (to: string) => {
      if (typeof window !== "undefined") {
        window.location.assign(to)
      }
    },
  }

  return {
    lms: {
      ...base,
      can: buildLmsCan(user),
      repository: createMockLmsRepository(key === "student"),
      openChat: (handoff: { userId?: number }) => {
        const query = handoff.userId ? `?user=${handoff.userId}` : ""

        if (typeof window !== "undefined") {
          window.location.assign(`/chat${query}`)
        }
      },
    },
    chat: {
      ...base,
      can: buildChatCan(user),
      repository: createMockChatRepository(user.id),
    },
  }
}
