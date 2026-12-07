import { createBrowserRouter, Navigate } from "react-router"

import { createChatRoutes } from "@/modules/chat/routes"
import { createLmsRoutes } from "@/modules/lms/routes"

import { runtimeStore } from "./runtime-store"
import { StandaloneShell } from "./standalone-shell"

/**
 * The single router of the workspace.
 * Modules only contribute route objects — they never mount a RouterProvider.
 */
export const router = createBrowserRouter([
  {
    path: "/",
    element: <StandaloneShell />,
    children: [
      { index: true, element: <Navigate to="/lms" replace /> },
      ...createLmsRoutes(() => runtimeStore.getRuntimes().lms),
      ...createChatRoutes(() => runtimeStore.getRuntimes().chat),
      { path: "*", element: <Navigate to="/lms" replace /> },
    ],
  },
])
