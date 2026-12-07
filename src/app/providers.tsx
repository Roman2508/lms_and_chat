import { ThemeProvider } from "next-themes"
import * as React from "react"

import { Toaster } from "@/components/ui/common/sonner"
import { TooltipProvider } from "@/components/ui/common/tooltip"
import { RuntimeProvider } from "@/integration/runtime-context"

import { runtimeStore } from "./runtime-store"

/**
 * Standalone preview providers.
 * This layer is NOT transferred to EMS: the integrated module reuses the
 * RootLayout providers of the host application.
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  const runtimes = React.useSyncExternalStore(
    runtimeStore.subscribe,
    runtimeStore.getRuntimes,
    runtimeStore.getRuntimes,
  )

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <RuntimeProvider runtimes={runtimes}>
        <TooltipProvider delayDuration={200}>
          {children}
          <Toaster />
        </TooltipProvider>
      </RuntimeProvider>
    </ThemeProvider>
  )
}
