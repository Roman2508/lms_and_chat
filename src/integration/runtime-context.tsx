import * as React from "react"

import type { ChatModuleRuntime, LmsModuleRuntime } from "./contracts"

export type ModuleRuntimes = {
  lms: LmsModuleRuntime
  chat: ChatModuleRuntime
}

const RuntimeContext = React.createContext<ModuleRuntimes | null>(null)

/**
 * Optional runtime provider.
 * It exists so that the host application can replace the runtime at runtime
 * (for example when the current EMS user changes) without recreating the router.
 */
export function RuntimeProvider({
  runtimes,
  children,
}: {
  runtimes: ModuleRuntimes
  children: React.ReactNode
}) {
  return <RuntimeContext.Provider value={runtimes}>{children}</RuntimeContext.Provider>
}

export function useModuleRuntimes(): ModuleRuntimes | null {
  return React.useContext(RuntimeContext)
}
