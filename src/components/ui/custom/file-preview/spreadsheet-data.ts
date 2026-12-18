import type { CSSProperties } from "react"
import type { Border, Cell, Color } from "exceljs"
import type { Range } from "xlsx"

const errorLabels = new Map([
  ["#N/A", "#Н/Д"],
  ["#DIV/0!", "#ДІЛ/0!"],
  ["#REF!", "#ПОСИЛ!"],
  ["#VALUE!", "#ЗНАЧ!"],
  ["#NAME?", "#ІМ’Я?"],
  ["#NUM!", "#ЧИСЛО!"],
  ["#NULL!", "#ПУСТО!"],
])

function errorText(code: string) {
  return errorLabels.get(code) ?? code
}

type CellData = { text: string; formula?: string; style?: CSSProperties; rotation?: number | "vertical" }
export type Sheet = {
  name: string
  rows: number
  columns: number
  width: (column: number) => number
  height: (row: number) => number
  merges: Range[]
  cell: (row: number, column: number) => CellData
}

const themeKeys = ["lt1", "dk1", "lt2", "dk2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"]
const defaults = ["FFFFFF", "000000", "EEECE1", "1F497D", "4F81BD", "C0504D", "9BBB59", "8064A2", "4BACC6", "F79646", "0000FF", "800080"]

function themeColors(xml?: string) {
  if (!xml) return defaults
  const scheme = new DOMParser().parseFromString(xml, "application/xml").getElementsByTagNameNS("*", "clrScheme")[0]
  return themeKeys.map((key, i) => {
    const node = scheme?.getElementsByTagNameNS("*", key)[0]?.firstElementChild
    return node?.getAttribute("lastClr") ?? node?.getAttribute("val") ?? defaults[i]
  })
}

function color(value: (Partial<Color> & { tint?: number; indexed?: number }) | undefined, theme: string[]) {
  if (!value) return
  const rgb = value.argb?.slice(-6) ?? (value.theme != null ? theme[value.theme] : undefined)
  if (!rgb || !/^[a-f0-9]{6}$/i.test(rgb)) return
  const tint = value.tint ?? 0
  if (!tint) return "#" + rgb
  const channels = [0, 2, 4].map(i => {
    const n = parseInt(rgb.slice(i, i + 2), 16)
    return Math.round(n + (tint > 0 ? 255 - n : n) * tint)
  })
  return "rgb(" + channels.join(",") + ")"
}

function edge(border: Partial<Border> | undefined, theme: string[]) {
  if (!border?.style) return
  const kind = border.style.toLowerCase()
  const line = kind === "double" ? "double" : kind.includes("dash") ? "dashed" : kind === "dotted" ? "dotted" : "solid"
  const size = kind === "double" || kind === "thick" ? 3 : kind.startsWith("medium") ? 2 : 1
  return size + "px " + line + " " + (color(border.color, theme) ?? "black")
}

function excelStyle(cell: Cell, theme: string[], numeric: boolean): CSSProperties {
  const { font, fill, alignment, border } = cell
  const h = alignment?.horizontal
  const v = alignment?.vertical
  return {
    fontFamily: font?.name ? '"' + font.name.replace(/"/g, "") + '", sans-serif' : undefined,
    fontSize: font?.size ? font.size + "pt" : undefined,
    fontWeight: font?.bold ? "bold" : undefined,
    fontStyle: font?.italic ? "italic" : undefined,
    textDecoration: [font?.underline && font.underline !== "none" && "underline", font?.strike && "line-through"].filter(Boolean).join(" "),
    color: color(font?.color, theme),
    backgroundColor: fill?.type === "pattern" && fill.pattern !== "none" ? color(fill.fgColor ?? fill.bgColor, theme) : undefined,
    direction: alignment?.readingOrder,
    textAlign: h === "centerContinuous" ? "center" : h === "distributed" ? "justify" : h === "fill" ? "left" : h ?? (numeric ? "right" : "start"),
    justifyContent: v === "top" ? "flex-start" : v === "middle" || v === "distributed" || v === "justify" ? "center" : "flex-end",
    whiteSpace: alignment?.wrapText ? "pre-wrap" : "pre",
    overflowWrap: "anywhere",
    borderTop: edge(border?.top, theme),
    borderBottom: edge(border?.bottom, theme),
    borderLeft: edge(border?.left, theme),
    borderRight: edge(border?.right, theme),
  }
}

export async function readSheets(data: ArrayBuffer, name: string): Promise<Sheet[]> {
  const { read, utils, SSF } = await import("xlsx")
  if (/\.xlsx$/i.test(name)) {
    const { default: ExcelJS } = await import("exceljs")
    const book = await new ExcelJS.Workbook().xlsx.load(data)
    const model = book.model
    const theme = themeColors(Object.values(model.themes ?? {})[0])
    return book.worksheets.filter(sheet => sheet.state === "visible").map<Sheet>(sheet => {
      const columns = sheet.columns ?? []
      const merges = (model.sheets.find(item => item.id === sheet.id)?.merges ?? [])
        .map(address => utils.decode_range(address))
      const mergedStarts = new Map(merges.map(range => [range.s.r + ":" + range.s.c, range]))
      const measure = document.createElement("canvas").getContext("2d")
      function width(index: number) {
        const col = columns[index]
        return col?.hidden ? 0 : Math.round((col?.width ?? sheet.properties.defaultColWidth ?? 8.43) * 7 + 5)
      }
      return {
        name: sheet.name,
        rows: sheet.rowCount,
        columns: sheet.columnCount,
        merges,
        width,
        height(index) {
          const row = sheet.findRow(index + 1)
          if (row?.hidden) return 0
          if (row?.height) return Math.round(row.height * 4 / 3)
          let height = Math.round((sheet.properties.defaultRowHeight ?? 15) * 4 / 3)
          if (!row || !measure) return height
          row.eachCell((cell, number) => {
            if (cell.isMerged && cell.master !== cell) return
            const size = cell.font?.size ?? 11
            const lineHeight = Math.ceil(size * 4 / 3 * 1.25)
            height = Math.max(height, lineHeight + 1)
            const rotation = cell.alignment?.textRotation
            if (!rotation && !cell.alignment?.wrapText) return
            const range = mergedStarts.get(index + ":" + (number - 1))
            if (range && range.e.r !== index) return
            let available = width(number - 1)
            if (range) {
              for (let i = number; i <= range.e.c; i++) available += width(i)
            }
            if (available <= 9) return
            measure.font = (cell.font?.bold ? "bold " : "") + size + 'pt "' + (cell.font?.name ?? "Calibri") + '", sans-serif'
            if (rotation) {
              const angle = rotation === "vertical" ? 0 : Math.abs(rotation) * Math.PI / 180
              const rotatedHeight = rotation === "vertical"
                ? Array.from(cell.text).length * lineHeight
                : measure.measureText(cell.text).width * Math.sin(angle) + lineHeight * Math.cos(angle)
              height = Math.max(height, Math.ceil(rotatedHeight) + 4)
              return
            }
            let lines = 0
            for (const paragraph of cell.text.split("\n")) {
              let used = 0
              lines++
              for (const word of paragraph.split(/(\s+)/)) {
                const length = measure.measureText(word).width
                if (used && used + length > available - 9) {
                  lines++
                  used = 0
                }
                const extra = Math.max(0, Math.ceil(length / (available - 9)) - 1)
                lines += extra
                used += length - extra * (available - 9)
              }
            }
            height = Math.max(height, lines * lineHeight + 2)
          })
          return height
        },
        cell(row, column) {
          const cell = sheet.findRow(row + 1)?.findCell(column + 1)
          if (!cell) return { text: "" }
          const formula = cell.formula
          const value = formula ? cell.result : cell.value
          let text = cell.text
          if (value && typeof value === "object" && "error" in value) text = errorText(value.error)
          else if (formula && value == null) text = "Результат не збережено"
          else if (typeof value === "number" || value instanceof Date) {
            const date = value instanceof Date
            text = date ? value.toLocaleDateString("uk-UA", { timeZone: "UTC" }) : String(value)
            if (cell.numFmt && cell.numFmt !== "General") {
              const date1904 = !!book.properties.date1904
              const serial = date ? value.getTime() / 86400000 + (date1904 ? 24107 : 25569) : value
              try {
                text = SSF.format(cell.numFmt, serial, { date1904 })
              } catch {
                // Keep the original value for unsupported custom formats.
              }
            }
          } else if (typeof value === "boolean") text = value ? "TRUE" : "FALSE"
          return { text, formula, rotation: cell.alignment?.textRotation, style: excelStyle(cell, theme, typeof value === "number" || value instanceof Date) }
        },
      }
    })
  }

  const csv = /\.csv$/i.test(name)
  const book = read(csv ? new TextDecoder().decode(data) : data, {
    type: csv ? "string" : "array", raw: csv, cellHTML: false, cellStyles: true, cellFormula: true,
  })
  return book.SheetNames.flatMap<Sheet>((title, index) => {
    if (book.Workbook?.Sheets?.[index]?.Hidden) return []
    const sheet = book.Sheets[title]
    const end = sheet["!ref"] && utils.decode_range(sheet["!ref"]).e
    return [{
      name: title,
      rows: end ? end.r + 1 : 0,
      columns: end ? end.c + 1 : 0,
      merges: sheet["!merges"] ?? [],
      width(index) {
        const col = sheet["!cols"]?.[index]
        return col?.hidden ? 0 : col?.wpx ?? 156
      },
      height(index) {
        const row = sheet["!rows"]?.[index]
        return row?.hidden ? 0 : row?.hpx ?? (row?.hpt ? row.hpt * 4 / 3 : 32)
      },
      cell(row, column) {
        const cell = sheet[utils.encode_cell({ r: row, c: column })]
        if (!cell) return { text: "" }
        const formula = csv ? undefined : cell.f
        const text = formula && cell.v == null ? "Результат не збережено" : utils.format_cell(cell)
        return {
          formula,
          text: cell.t === "e" ? errorText(text) : text,
          style: { textAlign: cell.t === "n" ? "right" : "left", backgroundColor: color({ argb: cell.s?.fgColor?.rgb }, defaults) },
        }
      },
    }]
  })
}
