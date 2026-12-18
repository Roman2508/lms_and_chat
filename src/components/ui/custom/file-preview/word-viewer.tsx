import { renderAsync } from "docx-preview"
import { MoveHorizontal, ZoomIn, ZoomOut } from "lucide-react"
import * as React from "react"
import { Button } from "@/components/ui/common/button"

const frameHtml = `<!doctype html><html lang="uk"><head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'">
<style>
  body { margin: 0; padding: 8px; }
  #pages { width: max-content; margin: auto; }
  #pages .docx-wrapper { background: transparent; padding: 0; }
  #pages section.docx { margin-bottom: 12px; box-shadow: 0 1px 5px #0002; }
</style></head><body><div id="pages"></div></body></html>`

export default function WordViewer({ url, name }: { url: string; name: string }) {
  const [frame, setFrame] = React.useState<Document | null>(null)
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading")
  const [zoom, setZoom] = React.useState(75)
  const [attempt, retry] = React.useReducer((n: number) => n + 1, 0)

  React.useEffect(() => {
    const pages = frame?.getElementById("pages")
    if (!frame || !pages) return
    const controller = new AbortController()
    const { signal } = controller
    async function load(target: HTMLElement) {
      try {
        const response = await fetch(url, { signal })
        if (!response.ok) throw new Error("DOCX unavailable")
        const data = await response.arrayBuffer()
        if (signal.aborted) return
        await renderAsync(data, target, target, {
          useBase64URL: true,
          renderAltChunks: false,
          ignoreFonts: true,
        })
        if (signal.aborted) return
        target.querySelectorAll("a").forEach(link => link.removeAttribute("href"))
        if (!target.querySelector("section")) throw new Error("Missing document")
        setStatus("ready")
      } catch {
        if (!signal.aborted) setStatus("error")
      }
    }
    void load(pages)
    return () => controller.abort()
  }, [url, frame])

  React.useLayoutEffect(() => {
    const pages = frame?.getElementById("pages")
    if (!frame || !pages || status !== "ready") return
    const fit = () => {
      const width = Math.max(1, frame.documentElement.clientWidth - 16)
      pages.style.zoom = String(width / Math.max(1, pages.offsetWidth) * zoom / 100)
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(frame.documentElement)
    observer.observe(pages)
    return () => observer.disconnect()
  }, [frame, zoom, status])

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col bg-muted">
      <iframe
        key={attempt}
        title={name}
        sandbox="allow-same-origin"
        srcDoc={frameHtml}
        onLoad={event => setFrame(event.currentTarget.contentDocument)}
        className="min-h-0 w-full flex-1 border-0"
        style={{ visibility: status === "ready" ? "visible" : "hidden" }}
      />
      {status !== "ready" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-3 text-center text-sm" role="status">
          {status === "loading" ? "Завантаження документа…" : <>
            Не вдалося відкрити документ Word.
            <Button variant="outline" onClick={() => { setFrame(null); setStatus("loading"); retry() }}>
              Спробувати ще раз
            </Button>
          </>}
        </div>
      ) : (
        <div className="flex shrink-0 items-center justify-center gap-1 border-t bg-card py-1">
          <Button variant="ghost" size="icon" aria-label="Зменшити" disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}><ZoomOut /></Button>
          <span className="w-12 text-center text-sm">{zoom}%</span>
          <Button variant="ghost" size="icon" aria-label="Збільшити" disabled={zoom >= 300} onClick={() => setZoom(zoom + 25)}><ZoomIn /></Button>
          <Button variant="ghost" size="icon" title="Підігнати за шириною" aria-label="Підігнати за шириною" onClick={() => setZoom(100)}><MoveHorizontal /></Button>
        </div>
      )}
    </div>
  )
}
