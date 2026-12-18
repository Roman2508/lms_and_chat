import * as React from "react"
import { ZoomIn, ZoomOut } from "lucide-react"
import { Button } from "@/components/ui/common/button"

import { readSheets, type Sheet } from "./spreadsheet-data"

function columnName(index: number) {
  let label = ""
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    label = String.fromCharCode(65 + (n - 1) % 26) + label
  }
  return label
}

const header = 30
const gutter = 68

function offsets(count: number, size: (index: number) => number) {
  const positions = new Float64Array(count + 1)
  for (let i = 0; i < count; i++) positions[i + 1] = positions[i] + Math.max(0, size(i))
  return positions
}

function visibleIndices(positions: Float64Array, from: number, length: number) {
  let lo = 0
  let hi = positions.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (positions[mid + 1] <= from) lo = mid + 1
    else hi = mid
  }
  const result: number[] = []
  for (let i = lo; i < positions.length - 1 && positions[i] < from + length; i++) {
    if (positions[i + 1] > positions[i]) result.push(i)
  }
  return result
}

function RotatedText({ text, angle }: { text: string; angle: number }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  React.useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => {
      // Measure in layout pixels so the grid zoom is applied only once.
      const radians = Math.abs(angle) * Math.PI / 180
      const cos = Math.cos(radians)
      const sin = Math.sin(radians)
      el.parentElement!.style.width = (el.offsetWidth * cos + el.offsetHeight * sin) + "px"
      el.parentElement!.style.height = (el.offsetHeight * cos + el.offsetWidth * sin) + "px"
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [angle, text])
  return (
    <span className="relative shrink-0">
      <span ref={ref} className="absolute left-1/2 top-1/2 w-max whitespace-pre"
        style={{ transform: `translate(-50%, -50%) rotate(${-angle}deg)` }}>{text}</span>
    </span>
  )
}

function SheetGrid({ sheet, scale }: { sheet: Sheet; scale: number }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const position = React.useRef({ top: 0, left: 0 })
  const [box, setBox] = React.useState({ top: 0, left: 0, width: 0, height: 0 })
  const [selection, setSelection] = React.useState<{ address: string; text: string; formula?: string }>()
  const x = React.useMemo(() => offsets(sheet.columns, sheet.width), [sheet])
  const y = React.useMemo(() => offsets(sheet.rows, sheet.height), [sheet])

  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.scrollTop = position.current.top * scale
    el.scrollLeft = position.current.left * scale
    const update = () => {
      position.current = { top: el.scrollTop / scale, left: el.scrollLeft / scale }
      setBox({ ...position.current, width: el.clientWidth / scale, height: el.clientHeight / scale })
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener("scroll", update)
    update()
    return () => {
      observer.disconnect()
      el.removeEventListener("scroll", update)
    }
  }, [scale])

  if (!sheet.rows || !sheet.columns) return <p className="m-auto text-sm">Аркуш порожній.</p>
  const columns = visibleIndices(x, Math.max(0, box.left - 120), box.width + 240)
  const rows = visibleIndices(y, Math.max(0, box.top - 80), box.height + 160)

  function renderCell(r: number, c: number, lastRow = r, lastCol = c) {
    const address = columnName(c) + (r + 1)
    const { text, style, formula, rotation } = sheet.cell(r, c)
    const align = style?.textAlign
    const rtl = style?.direction === "rtl"
    const right = align === "right" || (align === "start" && rtl)
    const alignItems = align === "center" ? "center" : right !== rtl ? "flex-end" : "flex-start"
    return (
      <button key={address} type="button" title={text} aria-label={address + " " + text}
        className="absolute flex flex-col justify-center overflow-hidden whitespace-pre border-b border-r border-slate-200 px-1 aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-primary"
        style={{
          alignItems,
          left: gutter + x[c], top: header + y[r],
          width: x[lastCol + 1] - x[c], height: y[lastRow + 1] - y[r], ...style,
        }}
        aria-pressed={selection?.address === address}
        onClick={() => setSelection(selection?.address === address ? undefined : { address, text, formula })}>
        {rotation === "vertical" ? (
          <span className="shrink-0" style={{ writingMode: "vertical-rl", textOrientation: "upright" }}>{text}</span>
        ) : rotation ? (
          <RotatedText text={text} angle={rotation} />
        ) : (
          <span className="block shrink-0" style={{
            width: style?.whiteSpace === "pre-wrap" || align === "justify" ? "100%" : "max-content",
            textAlign: align ?? "start",
          }}>{text}</span>
        )}
      </button>
    )
  }

  // Render a merged cell once, including when its anchor is outside the viewport.
  const covered = new Set<number>()
  const merged = []
  for (const { s, e } of sheet.merges) {
    if (e.r < rows[0] || s.r > rows[rows.length - 1] || e.c < columns[0] || s.c > columns[columns.length - 1]) continue
    if (e.r >= sheet.rows || e.c >= sheet.columns || s.r < 0 || s.c < 0) continue
    for (const r of rows) {
      if (r < s.r || r > e.r) continue
      for (const c of columns) if (c >= s.c && c <= e.c) covered.add(r * sheet.columns + c)
    }
    merged.push(renderCell(s.r, s.c, e.r, e.c))
  }

  return (
    <>
      <div className="flex min-h-9 shrink-0 items-center border-b bg-card text-sm">
        <strong className="w-[68px] shrink-0 text-center">{selection?.address ?? "—"}</strong>
        <span className="border-x px-3 font-serif italic text-muted-foreground">fx</span>
        <div className="max-h-24 min-w-0 flex-1 select-text overflow-auto whitespace-pre-wrap break-words px-3 py-1">
          {selection?.formula ? "=" + selection.formula : selection?.text}
        </div>
      </div>
      <div ref={ref} className="relative isolate min-h-0 flex-1 overflow-auto bg-muted text-sm md:overscroll-contain">
        <div className="relative bg-white text-black leading-tight"
          style={{ zoom: scale, width: gutter + x[sheet.columns], height: header + y[sheet.rows] }}>
          <div className="sticky top-0 z-20 border-b bg-muted text-foreground" style={{ height: header }}>
            {columns.map(c => <div key={c} className="absolute grid h-full place-items-center overflow-hidden border-r font-medium"
              style={{ left: gutter + x[c], width: x[c + 1] - x[c] }}>{columnName(c)}</div>)}
            <div className="sticky left-0 h-full border-r bg-muted" style={{ width: gutter }} />
          </div>
          <div className="sticky left-0 z-10 bg-muted text-foreground" style={{ width: gutter, height: y[sheet.rows] }}>
            {rows.map(r => <div key={r} className="absolute grid w-full place-items-center overflow-hidden border-b border-r"
              style={{ top: y[r], height: y[r + 1] - y[r] }}>{r + 1}</div>)}
          </div>
          {merged}
          {rows.map(r => columns.map(c => covered.has(r * sheet.columns + c) ? null : renderCell(r, c)))}
        </div>
      </div>
    </>
  )
}

export default function SpreadsheetViewer({ url, name }: { url: string; name: string }) {
  const [sheets, setSheets] = React.useState<Sheet[]>()
  const [active, setActive] = React.useState(0)
  const [zoom, setZoom] = React.useState(75)
  const [failed, setFailed] = React.useState(false)
  const [attempt, retry] = React.useReducer((n: number) => n + 1, 0)

  React.useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        const response = await fetch(url, { signal })
        if (!response.ok || response.headers.get("content-type")?.includes("text/html")) throw new Error()
        const data = await response.arrayBuffer()
        if (signal.aborted) return
        const result = await readSheets(data, name)
        if (!signal.aborted) setSheets(result)
      } catch {
        if (!signal.aborted) setFailed(true)
      }
    }
    void load()
    return () => controller.abort()
  }, [url, name, attempt])

  if (failed) return <div role="alert" className="m-auto space-y-3 text-center text-sm">
    <p>Не вдалося відкрити таблицю.</p>
    <Button variant="outline" onClick={() => { setFailed(false); retry() }}>Спробувати ще раз</Button>
  </div>
  if (!sheets) return <p role="status" className="m-auto">Завантаження таблиці…</p>
  if (!sheets.length) return <p className="m-auto">Немає видимих аркушів.</p>
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <SheetGrid key={active} sheet={sheets[active]} scale={zoom / 100} />
      <div className="flex shrink-0 items-center border-t bg-card p-1">
        <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto" aria-label="Аркуші">
          {sheets.map((sheet, index) => (
            <Button key={sheet.name} variant={active === index ? "secondary" : "ghost"}
              className="shrink-0" aria-pressed={active === index} onClick={() => setActive(index)}>
              {sheet.name}
            </Button>
          ))}
        </div>
        <div className="flex shrink-0 items-center border-l">
          <Button variant="ghost" size="icon" aria-label="Зменшити" disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}><ZoomOut /></Button>
          <Button variant="ghost" className="w-14 px-0" title="Скинути масштаб до 100%" onClick={() => setZoom(100)}>{zoom}%</Button>
          <Button variant="ghost" size="icon" aria-label="Збільшити" disabled={zoom >= 300} onClick={() => setZoom(zoom + 25)}><ZoomIn /></Button>
        </div>
      </div>
    </div>
  )
}
