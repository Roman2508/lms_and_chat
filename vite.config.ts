import path from "node:path"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

/**
 * The workspace root contains the read-only references `LMS.html` and `chat.html`.
 * Vite's HTML fallback resolves `/lms` to `LMS.html` and `/chat` to `chat.html`
 * (case-insensitive on Windows), which would shadow the SPA routes of the same name.
 * This middleware serves the SPA entry instead, keeping the references out of the app.
 */
function spaEntryFallback(): Plugin {
  return {
    name: "ems-spa-entry-fallback",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url ?? ""
        const pathname = url.split("?")[0].split("#")[0]

        if (pathname === "/lms" || pathname === "/chat") {
          req.url = `/index.html${url.slice(pathname.length)}`
        }

        next()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), spaEntryFallback()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
