import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { RouterProvider } from "react-router/dom"

import "@/index.css"

import "./palette.css"
import { AppProviders } from "./providers"
import { router } from "./router"

const container = document.getElementById("root")

if (!container) {
  throw new Error("Root container not found")
}

createRoot(container).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
)
