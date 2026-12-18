import * as React from "react"
import { MoveHorizontal, ZoomIn, ZoomOut } from "lucide-react"
import { getDocument, GlobalWorkerOptions, TextLayer, type PDFDocumentProxy, type RenderTask } from "pdfjs-dist/legacy/build/pdf.mjs"
import "./pdf-text-layer.css"
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"
import { Button } from "@/components/ui/common/button"

GlobalWorkerOptions.workerSrc = workerUrl

export default function PdfViewer({ url }: { url: string }) {
  const [pdf, setPdf] = React.useState<PDFDocumentProxy>()
  const [error, setError] = React.useState("")
  const [attempt, retry] = React.useReducer((n: number) => n + 1, 0)

  React.useEffect(() => {
    let active = true
    const loading = getDocument({ url, isEvalSupported: false })
    loading.promise.then(
      doc => { if (active) setPdf(doc) },
      reason => {
        if (active) setError(reason?.name === "PasswordException"
          ? "PDF захищено паролем. Завантажте оригінал, щоб відкрити його."
          : "Не вдалося відкрити PDF.")
      },
    )
    return () => {
      active = false
      void loading.destroy()
    }
  }, [url, attempt])

  if (error) return (
    <div role="alert" className="m-auto space-y-3 p-4 text-center text-sm">
      <p>{error}</p>
      <Button variant="outline" onClick={() => { setError(""); retry() }}>Спробувати ще раз</Button>
    </div>
  )
  if (!pdf) return <p role="status" className="m-auto">Завантаження PDF…</p>
  return <PdfPages pdf={pdf} />
}

function PdfPages({ pdf }: { pdf: PDFDocumentProxy }) {
  const area = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [zoom, setZoom] = React.useState(75)
  const [visible, setVisible] = React.useState(new Set<number>())

  React.useLayoutEffect(() => {
    const el = area.current!
    const observer = new ResizeObserver(() => setWidth(el.clientWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    const root = area.current!
    const observer = new IntersectionObserver(entries => {
      setVisible(current => {
        const next = new Set(current)
        for (const entry of entries) {
          const number = Number(entry.target.getAttribute("data-page"))
          if (entry.isIntersecting) next.add(number)
          else next.delete(number)
        }
        return next
      })
    }, { root, rootMargin: "400px 0px" })
    for (const child of Array.from(root.children)) observer.observe(child)
    return () => observer.disconnect()
  }, [pdf])

  return (
    <div className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col bg-muted">
      <div ref={area} className="min-h-0 flex-1 overflow-x-auto overflow-y-scroll p-2 md:overscroll-contain">
        {Array.from({ length: pdf.numPages }, (_, index) => (
          <PdfPage key={index} pdf={pdf} page={index + 1} width={width} zoom={zoom} visible={visible.has(index + 1)} />
        ))}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 border-t bg-card py-1">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" aria-label="Зменшити" disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}><ZoomOut /></Button>
          <span className="w-12 text-center text-sm">{zoom}%</span>
          <Button variant="ghost" size="icon" aria-label="Збільшити" disabled={zoom >= 300} onClick={() => setZoom(zoom + 25)}><ZoomIn /></Button>
          <Button variant="ghost" size="icon" title="Підігнати за шириною" aria-label="Підігнати за шириною" onClick={() => setZoom(100)}><MoveHorizontal /></Button>
        </div>
      </div>
    </div>
  )
}

function PdfPage({ pdf, page, width, zoom, visible }: {
  pdf: PDFDocumentProxy
  page: number
  width: number
  zoom: number
  visible: boolean
}) {
  const [aspect, setAspect] = React.useState(Math.SQRT2)
  const surface = React.useRef<HTMLDivElement>(null)
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading")
  const [attempt, retry] = React.useReducer((n: number) => n + 1, 0)

  React.useEffect(() => {
    if (!width || !visible) return
    const host = surface.current!
    let active = true
    let task: RenderTask | undefined
    let textLayer: TextLayer | undefined
    const overlay = document.createElement("div")
    const canvas = document.createElement("canvas")
    setStatus("loading")
    async function renderPage() {
      try {
        const source = await pdf.getPage(page)
        if (!active) return
        const base = source.getViewport({ scale: 1 })
        setAspect(base.height / base.width)
        const scale = Math.max(1, width - 16) / base.width * zoom / 100
        const viewport = source.getViewport({ scale })
        // Bound the backing buffer independently of the displayed page size.
        const ratio = Math.min(window.devicePixelRatio || 1, 2,
          Math.sqrt(8_000_000 / (viewport.width * viewport.height)),
          8192 / Math.max(viewport.width, viewport.height))
        canvas.width = Math.max(1, Math.floor(viewport.width * ratio))
        canvas.height = Math.max(1, Math.floor(viewport.height * ratio))
        canvas.style.width = viewport.width + "px"
        canvas.style.height = viewport.height + "px"
        canvas.className = "block max-w-none shadow-md"
        task = source.render({ canvas, viewport, transform: [ratio, 0, 0, ratio, 0, 0] })
        await task.promise
        if (!active) return
        host.replaceChildren(canvas)
        setStatus("ready")

        // Keep the canvas usable even when the PDF has no extractable text.
        try {
          overlay.className = "pdf-text-layer"
          overlay.style.setProperty("--total-scale-factor", String(scale * viewport.userUnit))
          textLayer = new TextLayer({
            container: overlay,
            viewport,
            textContentSource: source.streamTextContent(),
          })
          const rotated = viewport.rotation % 180 !== 0
          overlay.style.width = (rotated ? viewport.height : viewport.width) + "px"
          overlay.style.height = (rotated ? viewport.width : viewport.height) + "px"
          host.append(overlay)
          await textLayer.render()
        } catch {
          overlay.remove()
        }
      } catch {
        if (active) setStatus("error")
      }
    }
    void renderPage()
    return () => {
      active = false
      task?.cancel()
      textLayer?.cancel()
      overlay.remove()
      canvas.remove()
    }
  }, [pdf, page, width, zoom, attempt, visible])

  const pageWidth = Math.max(1, width - 16) * zoom / 100
  return (
    <div data-page={page} className="relative mx-auto mb-3 overflow-hidden bg-white text-slate-800 shadow-md"
      style={{ width: pageWidth, height: pageWidth * aspect }}>
        <div ref={surface} role="group" aria-label={`Сторінка ${page} з ${pdf.numPages}`} className="relative mx-auto w-fit" />
        {visible && status === "loading" && <p role="status" className="p-4 text-center text-sm">Завантаження сторінки…</p>}
        {visible && status === "error" && (
          <div role="alert" className="space-y-2 p-4 text-center text-sm">
            <p>Не вдалося показати сторінку.</p>
            <Button variant="outline" onClick={retry}>Повторити</Button>
          </div>
        )}
    </div>
  )
}
