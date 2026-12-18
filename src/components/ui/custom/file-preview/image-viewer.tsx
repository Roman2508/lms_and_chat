import { Maximize, Minimize, RotateCw, ZoomIn, ZoomOut } from "lucide-react"
import * as React from "react"
import { Button } from "@/components/ui/common/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/common/dialog"

type Point = { x: number; y: number }
const origin = { x: 0, y: 0, scale: 1 }
const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(limit, n))

function gesture(points: Map<number, Point>) {
  const [a, b] = points.values()
  if (!b) return { ...a, distance: 0 }
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    distance: Math.hypot(a.x - b.x, a.y - b.y),
  }
}

export default function ImageViewer({ url, name }: { url: string; name: string }) {
  const root = React.useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = React.useState<HTMLDivElement | null>(null)
  const pointers = React.useRef(new Map<number, Point>())
  const [view, setView] = React.useState(origin)
  const [turn, setTurn] = React.useState(0)
  const [size, setSize] = React.useState({ width: 0, height: 0 })
  const [image, setImage] = React.useState<{ width: number; height: number }>()
  const [failed, setFailed] = React.useState(false)
  const [attempt, retry] = React.useReducer((n: number) => n + 1, 0)
  const [fullscreen, setFullscreen] = React.useState(false)
  const [overlay, setOverlay] = React.useState(false)

  React.useLayoutEffect(() => {
    const el = viewport
    if (!el) return
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => {
      observer.disconnect()
      pointers.current.clear()
    }
  }, [viewport])

  React.useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === root.current)
    document.addEventListener("fullscreenchange", sync)
    return () => document.removeEventListener("fullscreenchange", sync)
  }, [])

  async function toggleScreen() {
    if (overlay) return setOverlay(false)
    if (fullscreen) return document.exitFullscreen()
    try {
      if (!root.current?.requestFullscreen) return setOverlay(true)
      await root.current.requestFullscreen()
    } catch {
      setOverlay(true)
    }
  }

  const width = image ? (turn % 2 ? image.height : image.width) : 1
  const height = image ? (turn % 2 ? image.width : image.height) : 1
  const fit = Math.min(size.width / width, size.height / height)
  const xLimit = (scale: number) => Math.max(0, (width * fit * scale - size.width) / 2)
  const yLimit = (scale: number) => Math.max(0, (height * fit * scale - size.height) / 2)
  const x = clamp(view.x, xLimit(view.scale))
  const y = clamp(view.y, yLimit(view.scale))

  // Keep the same image point under the pointer or the midpoint of a pinch.
  function transform(factor: number, from: Point = origin, to: Point = from) {
    setView(prev => {
      const scale = Math.min(8, Math.max(0.5, prev.scale * factor))
      const ratio = scale / prev.scale
      return {
        scale,
        x: clamp(to.x + (clamp(prev.x, xLimit(prev.scale)) - from.x) * ratio, xLimit(scale)),
        y: clamp(to.y + (clamp(prev.y, yLimit(prev.scale)) - from.y) * ratio, yLimit(scale)),
      }
    })
  }

  function point(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 }
  }

  const screenLabel = fullscreen || overlay ? "Вийти з повноекранного режиму" : "На весь екран"
  const viewer = (
    <div ref={root} className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-muted">
      <div
        ref={setViewport}
        className="relative min-h-0 flex-1 overflow-hidden select-none"
        style={{ touchAction: image ? "none" : "auto", cursor: view.scale > 1 ? "grab" : "auto" }}
        onPointerDown={event => {
          const points = pointers.current
          if (!image || event.button !== 0 || points.size >= 2) return
          event.currentTarget.setPointerCapture(event.pointerId)
          points.set(event.pointerId, point(event))
        }}
        onPointerMove={event => {
          const points = pointers.current
          if (!points.has(event.pointerId)) return
          const before = gesture(points)
          points.set(event.pointerId, point(event))
          const after = gesture(points)
          transform(before.distance ? after.distance / before.distance : 1, before, after)
        }}
        onLostPointerCapture={event => pointers.current.delete(event.pointerId)}
      >
        {!failed && (
          <img
            key={attempt}
            src={url}
            alt={name}
            draggable={false}
            onLoad={({ currentTarget }) => setImage({ width: currentTarget.naturalWidth || 1, height: currentTarget.naturalHeight || 1 })}
            onError={() => { setImage(undefined); setFailed(true) }}
            className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
            style={{
              visibility: image ? "visible" : "hidden",
              width: image && image.width * fit,
              height: image && image.height * fit,
              transform: `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${turn * 90}deg) scale(${view.scale})`,
            }}
          />
        )}
        {!image && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm" role="status">
            {failed ? <>
              Не вдалося відкрити зображення.
              <Button variant="outline" onClick={() => { setFailed(false); retry() }}>Спробувати ще раз</Button>
            </> : "Завантаження зображення…"}
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-center gap-1 border-t bg-card py-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))]">
        <Button variant="ghost" size="icon" disabled={!image || view.scale <= 0.5} aria-label="Зменшити" onClick={() => transform(0.8)}><ZoomOut /></Button>
        <Button variant="ghost" className="w-16 px-0" title="Вмістити зображення" onClick={() => setView(origin)}>{Math.round(view.scale * 100)}%</Button>
        <Button variant="ghost" size="icon" disabled={!image || view.scale >= 8} aria-label="Збільшити" onClick={() => transform(1.25)}><ZoomIn /></Button>
        <Button variant="ghost" size="icon" disabled={!image} aria-label="Повернути на 90°" onClick={() => { setTurn((turn + 1) % 4); setView(origin) }}><RotateCw /></Button>
        <Button variant="ghost" size="icon" aria-label={screenLabel} title={screenLabel} onClick={toggleScreen}>{fullscreen || overlay ? <Minimize /> : <Maximize />}</Button>
      </div>
    </div>
  )

  if (!overlay) return viewer
  return (
    <Dialog open onOpenChange={setOverlay}>
      <DialogContent className="flex h-screen h-[100dvh] max-w-none flex-col gap-0 border-0 p-0 sm:rounded-none">
        <DialogTitle className="sr-only">{name}</DialogTitle>
        {viewer}
      </DialogContent>
    </Dialog>
  )
}
