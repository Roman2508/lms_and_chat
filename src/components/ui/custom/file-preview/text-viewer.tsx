import * as React from "react"
import { Button } from "@/components/ui/common/button"

type State = { status: "loading" | "error" } | { status: "ready"; text: string; highlighted?: string }

export function TextViewer({ url, extension }: { url: string; extension: string }) {
  const [state, setState] = React.useState<State>({ status: "loading" })
  const [attempt, retry] = React.useReducer((n: number) => n + 1, 0)

  React.useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setState({ status: "loading" })
    async function load() {
      try {
        const response = await fetch(url, { signal })
        if (!response.ok || (extension !== "html" && response.headers.get("content-type")?.includes("text/html"))) {
          throw new Error("File unavailable")
        }
        const text = await response.text()
        if (signal.aborted) return
        let highlighted: string | undefined
        // Avoid expensive syntax parsing for large sources.
        if (extension !== "txt" && text.length <= 200_000) {
          try {
            const { highlightCode } = await import("./highlight-code")
            if (!signal.aborted) highlighted = highlightCode(text, extension)
          } catch {
            // Plain text remains available if the language module fails.
          }
        }
        if (!signal.aborted) setState({ status: "ready", text, highlighted })
      } catch {
        if (!signal.aborted) setState({ status: "error" })
      }
    }
    void load()
    return () => controller.abort()
  }, [url, extension, attempt])

  if (state.status === "loading") return <p>Завантаження файлу…</p>
  if (state.status === "error") {
    return (
      <div role="alert" className="space-y-3">
        <p>Не вдалося завантажити файл.</p>
        <Button type="button" variant="outline" onClick={retry}>Спробувати ще раз</Button>
      </div>
    )
  }
  if (!state.text) return <p>Файл порожній.</p>
  if (extension !== "txt") return (
    <pre className="overflow-x-auto text-left font-mono text-sm leading-relaxed [tab-size:2] [&_.hljs-keyword]:text-primary [&_.hljs-tag]:text-info [&_.hljs-name]:text-primary [&_.hljs-string]:text-success [&_.hljs-number]:text-warning [&_.hljs-attr]:text-info [&_.hljs-attribute]:text-info [&_.hljs-comment]:text-muted-foreground [&_.hljs-title]:text-info [&_.hljs-section]:text-primary [&_.hljs-literal]:text-primary [&_.hljs-selector-class]:text-primary">
      {state.highlighted
        ? <code dangerouslySetInnerHTML={{ __html: state.highlighted }} />
        : <code>{state.text}</code>}
    </pre>
  )
  return <pre className="whitespace-pre-wrap break-words text-left font-sans leading-relaxed">{state.text}</pre>
}
