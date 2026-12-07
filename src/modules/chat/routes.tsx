import type { RouteObject } from "react-router"

import { lazy } from "react"

import type { ChatModuleRuntime } from "@/integration/contracts"

import { useModuleRuntimes } from "@/integration/runtime-context"

const ChatPage = lazy(() => import("./pages/chat-page").then((module) => ({ default: module.ChatPage })))

export const CHAT_ROUTE_PREFIX = "/chat"

/**
 * Chat route factory. It returns route objects for the host router
 * and never creates its own RouterProvider.
 */
export function createChatRoutes(getRuntime: () => ChatModuleRuntime): RouteObject[] {
  return [
    {
      path: CHAT_ROUTE_PREFIX,
      children: [{ index: true, element: <ChatPageWithRuntime getRuntime={getRuntime} /> }],
    },
  ]
}

/**
 * Resolves the runtime for the current render.
 * The context keeps the page reactive when the host application swaps the runtime.
 */
function useChatRuntime(getRuntime: () => ChatModuleRuntime): ChatModuleRuntime {
  const runtimes = useModuleRuntimes()

  return runtimes?.chat ?? getRuntime()
}

function ChatPageWithRuntime({ getRuntime }: { getRuntime: () => ChatModuleRuntime }) {
  return <ChatPage runtime={useChatRuntime(getRuntime)} />
}
