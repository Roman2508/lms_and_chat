import type { ChatModuleRuntime, LmsModuleRuntime } from "@/integration/contracts"

import { createMockModuleRuntimes, findMockIdentity, type MockRoleKey } from "@/mocks/mock-runtime"

export type AppRuntimes = {
  lms: LmsModuleRuntime
  chat: ChatModuleRuntime
}

type Listener = () => void

/**
 * Standalone preview runtime store.
 * It mimics the EMS runtime composition (current user, permission helper, navigation)
 * and is replaced by `createEmsRuntime()` during the real integration.
 */
class RuntimeStore {
  private role: MockRoleKey = "teacher"
  private listeners = new Set<Listener>()
  private cache: { role: MockRoleKey; runtimes: AppRuntimes } | null = null

  getRole = (): MockRoleKey => this.role

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener)

    return () => {
      this.listeners.delete(listener)
    }
  }

  setRole = (role: MockRoleKey): void => {
    if (role === this.role) {
      return
    }

    this.role = role
    this.cache = null
    this.listeners.forEach((listener) => listener())
  }

  getRuntimes = (): AppRuntimes => {
    if (this.cache && this.cache.role === this.role) {
      return this.cache.runtimes
    }

    const runtimes = createMockModuleRuntimes(this.role)

    this.cache = { role: this.role, runtimes }

    return runtimes
  }
}

export const runtimeStore = new RuntimeStore()

export function currentUserName(): string {
  return findMockIdentity(runtimeStore.getRole()).user.name
}
